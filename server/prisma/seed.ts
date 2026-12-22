/**
 * Seed демо-данных.
 *
 * Основная заявка №853933 загружается из учебных материалов (materials/order.json),
 * плюс три дополнительные заявки в разных состояниях, чтобы проверяющий мог
 * увидеть, как меняется интерфейс (бриф: "предусмотрите несколько состояний").
 *
 * Запуск: npm run db:seed (идемпотентен — пересоздаёт данные).
 */
import { PrismaClient, type Prisma } from '@prisma/client';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const materials = JSON.parse(
  readFileSync(path.resolve(__dirname, '../../materials/order.json'), 'utf-8'),
) as {
  number: string;
  payer: { name: string; inn: string; kpp: string; address: string; email: string };
  items: {
    id: number;
    clientName: string;
    supplierName: string | null;
    supplierSku: string | null;
    quantity: number;
    unit: string;
    unitPriceKopecks: number | null;
    lineTotalKopecks: number | null;
    shippingEta: string | null;
    status: string;
  }[];
};

const daysAgo = (n: number) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

type ItemSeed = {
  position: number;
  clientName: string;
  supplierName?: string | null;
  supplierSku?: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks?: number | null;
  shippingEta?: string | null;
  status: 'PENDING' | 'MATCHED';
};

async function createOrder(opts: {
  id: string;
  createdAt: Date;
  processingStatus: Prisma.OrderUpdateInput['processingStatus'];
  paymentStatus?: 'UNPAID' | 'PAID';
  invoiceIssuedAt?: Date | null;
  payer?: Partial<materials['payer']>;
  items: ItemSeed[];
  events: {
    at: Date;
    processingStatus?: string;
    paymentStatus?: string;
    note?: string;
    actor?: string;
  }[];
}) {
  const payer = {
    name: materials.payer.name,
    inn: materials.payer.inn,
    kpp: materials.payer.kpp,
    address: materials.payer.address,
    email: materials.payer.email,
    ...opts.payer,
  };

  return prisma.order.create({
    data: {
      id: opts.id,
      createdAt: opts.createdAt,
      processingStatus: opts.processingStatus as never,
      paymentStatus: (opts.paymentStatus ?? 'UNPAID') as never,
      invoiceIssuedAt: opts.invoiceIssuedAt ?? null,
      payerName: payer.name,
      payerInn: payer.inn,
      payerKpp: payer.kpp,
      payerAddress: payer.address,
      payerEmail: payer.email,
      items: {
        create: opts.items.map((item) => ({
          position: item.position,
          clientName: item.clientName,
          supplierName: item.supplierName ?? null,
          supplierSku: item.supplierSku ?? null,
          quantity: item.quantity,
          unit: item.unit,
          unitPriceKopecks: item.unitPriceKopecks ?? null,
          lineTotalKopecks:
            item.unitPriceKopecks != null ? item.quantity * item.unitPriceKopecks : null,
          shippingEta: item.shippingEta ?? null,
          status: item.status,
        })),
      },
      events: {
        create: opts.events.map((e) => ({
          at: e.at,
          processingStatus: (e.processingStatus as never) ?? null,
          paymentStatus: (e.paymentStatus as never) ?? null,
          note: e.note ?? null,
          actor: e.actor ?? 'system',
        })),
      },
    },
  });
}

async function main() {
  await prisma.orderEvent.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();

  // ── Заявка из учебных материалов ─────────────────────────────────────────
  await createOrder({
    id: materials.number, // 853933
    createdAt: daysAgo(6),
    processingStatus: 'INVOICE_ISSUED',
    paymentStatus: 'UNPAID',
    invoiceIssuedAt: daysAgo(1),
    items: materials.items.map((item, idx) => ({
      position: idx + 1,
      clientName: item.clientName,
      supplierName: item.supplierName,
      supplierSku: item.supplierSku,
      quantity: item.quantity,
      unit: item.unit,
      unitPriceKopecks: item.unitPriceKopecks,
      shippingEta: item.shippingEta,
      status: item.status === 'matched' ? 'MATCHED' : 'PENDING',
    })),
    events: [
      { at: daysAgo(6), processingStatus: 'RECEIVED', note: 'Заявка поступила из учётной системы компании', actor: 'system' },
      { at: daysAgo(5), processingStatus: 'MATCHING', note: 'Менеджер начал подбор товаров поставщиков', actor: 'admin' },
      { at: daysAgo(2), processingStatus: 'AWAITING_CONFIRMATION', note: 'Подобрано 9 из 10 позиций: 1 позиция ждёт уточнения у поставщика. Предложение отправлено покупателю', actor: 'admin' },
      { at: daysAgo(1), processingStatus: 'INVOICE_ISSUED', note: 'Счёт DEMO-853933 выставлен', actor: 'admin' },
    ],
  });

  // ── Заявка "Предложение готово, ждёт подтверждения покупателем" ─────────
  await createOrder({
    id: '853934',
    createdAt: daysAgo(4),
    processingStatus: 'AWAITING_CONFIRMATION',
    invoiceIssuedAt: null,
    items: [
      { position: 1, clientName: 'Труба НПВХ SN4 Ду110, 2 м', supplierName: 'Труба ПВХ для наружной канализации DN110 SN4, 2000 мм', supplierSku: 'DEMO-002', quantity: 10, unit: 'шт.', unitPriceKopecks: 90500, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
      { position: 2, clientName: 'Отвод DN110 45°', supplierName: 'Отвод ПВХ для наружной канализации DN110, 45°', supplierSku: 'DEMO-003', quantity: 5, unit: 'шт.', unitPriceKopecks: 41000, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
      { position: 3, clientName: 'Муфта DN110', supplierName: 'Муфта ПВХ соединительная для наружной канализации DN110', supplierSku: 'DEMO-006', quantity: 6, unit: 'шт.', unitPriceKopecks: 26500, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
    ],
    events: [
      { at: daysAgo(4), processingStatus: 'RECEIVED', note: 'Заявка поступила из учётной системы компании', actor: 'system' },
      { at: daysAgo(3), processingStatus: 'MATCHING', note: 'Менеджер начал подбор товаров', actor: 'admin' },
      { at: daysAgo(1), processingStatus: 'AWAITING_CONFIRMATION', note: 'Все позиции подобраны. Предложение готово к подтверждению', actor: 'admin' },
    ],
  });

  // ── Заявка "Идёт подбор" (прогресс 4 из 6) ───────────────────────────────
  await createOrder({
    id: '853930',
    createdAt: daysAgo(1),
    processingStatus: 'MATCHING',
    items: [
      { position: 1, clientName: 'Заглушка DN110', supplierName: 'Заглушка ПВХ для наружной канализации DN110', supplierSku: 'DEMO-007', quantity: 10, unit: 'шт.', unitPriceKopecks: 19000, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
      { position: 2, clientName: 'Клапан обратный DN110', supplierName: 'Клапан обратный канализационный DN110', supplierSku: 'DEMO-009', quantity: 1, unit: 'шт.', unitPriceKopecks: 862100, shippingEta: '5-7 рабочих дней после оплаты', status: 'MATCHED' },
      { position: 3, clientName: 'Тройник DN110 45°', supplierName: 'Тройник ПВХ для наружной канализации DN110, 45°', supplierSku: 'DEMO-005', quantity: 4, unit: 'шт.', unitPriceKopecks: 98000, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
      { position: 4, clientName: 'Отвод DN110 87°', supplierName: 'Отвод ПВХ для наружной канализации DN110, 87°', supplierSku: 'DEMO-004', quantity: 3, unit: 'шт.', unitPriceKopecks: 45500, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
      { position: 5, clientName: 'Труба DN160, 3 м', quantity: 6, unit: 'шт.', status: 'PENDING' },
      { position: 6, clientName: 'Тройник DN160/110 45°', quantity: 2, unit: 'шт.', status: 'PENDING' },
    ],
    events: [
      { at: daysAgo(1), processingStatus: 'RECEIVED', note: 'Заявка поступила из учётной системы компании', actor: 'system' },
      { at: daysAgo(0), processingStatus: 'MATCHING', note: 'Подобрано 4 из 6 позиций', actor: 'admin' },
    ],
  });

  // ── Завершённая оплаченная заявка ────────────────────────────────────────
  await createOrder({
    id: '853901',
    createdAt: daysAgo(20),
    processingStatus: 'COMPLETED',
    paymentStatus: 'PAID',
    invoiceIssuedAt: daysAgo(18),
    items: [
      { position: 1, clientName: 'Муфта DN110', supplierName: 'Муфта ПВХ соединительная для наружной канализации DN110', supplierSku: 'DEMO-006', quantity: 20, unit: 'шт.', unitPriceKopecks: 26500, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
      { position: 2, clientName: 'Заглушка DN110', supplierName: 'Заглушка ПВХ для наружной канализации DN110', supplierSku: 'DEMO-007', quantity: 15, unit: 'шт.', unitPriceKopecks: 19000, shippingEta: '2-3 рабочих дня после оплаты', status: 'MATCHED' },
    ],
    events: [
      { at: daysAgo(20), processingStatus: 'RECEIVED', note: 'Заявка поступила из учётной системы компании', actor: 'system' },
      { at: daysAgo(19), processingStatus: 'MATCHING', note: 'Подбор товаров', actor: 'admin' },
      { at: daysAgo(18), processingStatus: 'AWAITING_CONFIRMATION', note: 'Предложение готово', actor: 'admin' },
      { at: daysAgo(18), processingStatus: 'INVOICE_ISSUED', note: 'Счёт выставлен', actor: 'admin' },
      { at: daysAgo(17), paymentStatus: 'PAID', note: 'Оплата поступила', actor: 'admin' },
      { at: daysAgo(16), processingStatus: 'SHIPPING', note: 'Заказ передан в доставку', actor: 'admin' },
      { at: daysAgo(10), processingStatus: 'COMPLETED', note: 'Заказ доставлен', actor: 'admin' },
    ],
  });

  console.log('Seed completed: 4 заявки (853933 — учебная, + 3 демо-состояния).');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());