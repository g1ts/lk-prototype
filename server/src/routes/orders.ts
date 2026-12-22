import { Router } from 'express';
import { prisma } from '../db.js';
import { toSummaryDto, toDetailDto } from '../serialize.js';
import { buildInvoicePdf } from '../invoice.js';

export const ordersRouter = Router();

/** Список заявок покупателя (демо — одна запись "покупателя"). */
ordersRouter.get('/', async (_req, res) => {
  const orders = await prisma.order.findMany({
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  });
  res.json(orders.map(toSummaryDto));
});

/** Карточка заявки: реквизиты, статусы, позиции, история. */
ordersRouter.get('/:number', async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.number },
    include: { items: true, events: true },
  });
  if (!order) {
    res.status(404).json({ error: 'Заявка не найдена' });
    return;
  }
  res.json(toDetailDto(order));
});

/**
 * Подтверждение предложения покупателем.
 * Единственное "действие покупателя" в процессе обработки.
 */
ordersRouter.post('/:number/confirm', async (req, res) => {
  const order = await prisma.order.findUnique({ where: { id: req.params.number } });
  if (!order) {
    res.status(404).json({ error: 'Заявка не найдена' });
    return;
  }
  if (order.processingStatus !== 'AWAITING_CONFIRMATION') {
    res.status(409).json({
      error: `Подтверждение доступно только для статуса «Предложение готово» (текущий: ${order.processingStatus})`,
    });
    return;
  }
  const updated = await prisma.$transaction(async (tx) => {
    await tx.order.update({
      where: { id: order.id },
      data: { processingStatus: 'INVOICE_ISSUED', invoiceIssuedAt: new Date() },
    });
    await tx.orderEvent.create({
      data: {
        orderId: order.id,
        processingStatus: 'INVOICE_ISSUED',
        note: 'Покупатель подтвердил предложение, счёт выставлен',
        actor: 'buyer',
      },
    });
    // Перечитываем заказ после создания события — иначе в ответе не будет
    // только что добавленного события (таймлайн на клиенте отстанет).
    return tx.order.findUniqueOrThrow({
      where: { id: order.id },
      include: { items: true, events: true },
    });
  });
  res.json(toDetailDto(updated));
});

/** PDF-счёт, генерируемый из данных заявки (pdfmake, кириллица из коробки). */
ordersRouter.get('/:number/invoice.pdf', async (req, res) => {
  const order = await prisma.order.findUnique({
    where: { id: req.params.number },
    include: { items: true },
  });
  if (!order) {
    res.status(404).json({ error: 'Заявка не найдена' });
    return;
  }
  const pdf = await buildInvoicePdf(order);
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="invoice-${order.id}.pdf"; filename*=UTF-8''invoice-${order.id}.pdf`,
  );
  res.setHeader('Content-Length', pdf.length);
  res.send(pdf);
});