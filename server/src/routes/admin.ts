import { Router, type Request, type Response, type NextFunction } from 'express';
import { z } from 'zod';
import { prisma } from '../db.js';
import { toSummaryDto, toDetailDto } from '../serialize.js';
import { isProcessingStatus, isPaymentStatus, canTransition } from '../statuses.js';
import { lineTotal } from '../money.js';

export const adminRouter = Router();

/**
 * Прототип: простой токен вместо полноценной авторизации.
 * В README описано, как это выглядело бы в боевой системе (роли, JWT, аудит).
 */
const ADMIN_TOKEN = process.env.ADMIN_TOKEN ?? 'demo-admin';

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const token = req.header('x-admin-token');
  if (token !== ADMIN_TOKEN) {
    res.status(401).json({ error: 'Требуется админ-токен (заголовок x-admin-token)' });
    return;
  }
  next();
}

adminRouter.use(requireAdmin);

const orderPatchSchema = z.object({
  processingStatus: z.string().optional(),
  paymentStatus: z.string().optional(),
});

/** Переключение статусов обработки/оплаты (демонстрация состояний UI). */
adminRouter.patch('/orders/:number', async (req, res) => {
  const parsed = orderPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Некорректное тело запроса', details: parsed.error.flatten() });
    return;
  }
  const { processingStatus, paymentStatus } = parsed.data;
  if (processingStatus !== undefined && !isProcessingStatus(processingStatus)) {
    res.status(400).json({ error: `Неизвестный статус обработки: ${processingStatus}` });
    return;
  }
  if (paymentStatus !== undefined && !isPaymentStatus(paymentStatus)) {
    res.status(400).json({ error: `Неизвестный статус оплаты: ${paymentStatus}` });
    return;
  }

  const order = await prisma.order.findUnique({ where: { id: req.params.number } });
  if (!order) {
    res.status(404).json({ error: 'Заявка не найдена' });
    return;
  }

  // Проверяем допустимость перехода обработки. Оплата может приходить в том же
  // запросе — для проверки перехода учитываем новое состояние оплаты, иначе
  // «оплатить и сразу отгрузить» одним PATCH всегда давало бы 409.
  if (processingStatus && processingStatus !== order.processingStatus) {
    const effectivePayment = paymentStatus ?? order.paymentStatus;
    const check = canTransition(order.processingStatus, processingStatus, effectivePayment);
    if (!check.ok) {
      res.status(409).json({ error: check.reason });
      return;
    }
  }

  const data: Record<string, unknown> = {};
  const events: { orderId: string; processingStatus?: string; paymentStatus?: string; note: string; actor: string }[] = [];

  if (processingStatus && processingStatus !== order.processingStatus) {
    data.processingStatus = processingStatus;
    if (processingStatus === 'INVOICE_ISSUED' && !order.invoiceIssuedAt) {
      data.invoiceIssuedAt = new Date();
    }
    events.push({
      orderId: order.id,
      processingStatus,
      note: `Статус обработки изменён на «${processingStatus}» (админ)`,
      actor: 'admin',
    });
  }
  if (paymentStatus && paymentStatus !== order.paymentStatus) {
    data.paymentStatus = paymentStatus;
    events.push({
      orderId: order.id,
      paymentStatus,
      note:
        paymentStatus === 'PAID'
          ? 'Оплата поступила (админ)'
          : 'Статус оплаты сброшен на «Не оплачен» (админ)',
      actor: 'admin',
    });
  }

  if (Object.keys(data).length === 0) {
    res.status(400).json({ error: 'Нечего обновлять' });
    return;
  }

  const updated = await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: data as never,
    });
    for (const e of events) {
      await tx.orderEvent.create({ data: e as never });
    }
    // Перечитываем заказ после создания событий — в ответе должны быть
    // все новые записи истории (таймлайн на клиенте обновляется из ответа).
    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { items: true, events: true },
    });
  });

  res.json(toDetailDto(updated));
});

const itemPatchSchema = z.object({
  supplierName: z.string().min(1).nullable().optional(),
  supplierSku: z.string().min(1).nullable().optional(),
  quantity: z.number().int().positive().optional(),
  unitPriceKopecks: z.number().int().nonnegative().nullable().optional(),
  shippingEta: z.string().nullable().optional(),
  status: z.enum(['PENDING', 'MATCHED']).optional(),
});

/**
 * Правка позиции: цена/количество, либо "подбор" pending-позиции.
 * Итог пересчитывается сервером.
 */
adminRouter.patch('/items/:id', async (req, res) => {
  const parsed = itemPatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Некорректное тело запроса', details: parsed.error.flatten() });
    return;
  }
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) {
    res.status(400).json({ error: 'Некорректный id позиции' });
    return;
  }

  const existing = await prisma.orderItem.findUnique({
    where: { id },
    include: { order: { include: { events: true } } },
  });
  if (!existing) {
    res.status(404).json({ error: 'Позиция не найдена' });
    return;
  }

  const data: Record<string, unknown> = { ...parsed.data };

  // Пересчёт суммы строки.
  const quantity = parsed.data.quantity ?? existing.quantity;
  const price =
    parsed.data.unitPriceKopecks !== undefined
      ? parsed.data.unitPriceKopecks
      : existing.unitPriceKopecks;
  data.lineTotalKopecks = lineTotal(quantity, price ?? null);

  // При переводе в MATCHED обязательны товар поставщика и цена.
  const nextStatus = parsed.data.status ?? existing.status;
  const supplierName = parsed.data.supplierName !== undefined ? parsed.data.supplierName : existing.supplierName;
  if (nextStatus === 'MATCHED' && (!supplierName || price == null)) {
    res.status(400).json({ error: 'Для «подобрано» нужны наименование товара поставщика и цена' });
    return;
  }
  data.status = nextStatus;

  const updated = await prisma.$transaction(async (tx) => {
    const item = await tx.orderItem.update({ where: { id }, data: data as never });
    if (nextStatus === 'MATCHED' && existing.status === 'PENDING') {
      const order = existing.order;
      const stillPending =
        (await tx.orderItem.count({
          where: { orderId: order.id, status: 'PENDING', id: { not: id } },
        })) > 0;
      if (!stillPending && order.processingStatus === 'MATCHING') {
        await tx.order.update({
          where: { id: order.id },
          data: { processingStatus: 'AWAITING_CONFIRMATION' },
        });
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            processingStatus: 'AWAITING_CONFIRMATION',
            note: 'Все позиции подобраны — предложение готово к подтверждению',
            actor: 'admin',
          },
        });
      }
    }
    return tx.order.findUniqueOrThrow({
      where: { id: existing.orderId },
      include: { items: true, events: true },
    });
  });

  res.json(toDetailDto(updated));
});

/** Список заявок для админки. */
adminRouter.get('/orders', async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders.map(toSummaryDto));
});