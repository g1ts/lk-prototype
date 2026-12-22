import { createRequire } from 'node:module';
import type { Order, OrderItem } from '@prisma/client';
import { formatKopecks, orderTotalKopecks } from './money.js';

const require = createRequire(import.meta.url);

// pdfmake идёт с vfs-шрифтом Roboto (поддержка кириллицы) — ничего не нужно
// устанавливать в систему, генерация работает "из коробки".
const pdfFonts = require('pdfmake/build/vfs_fonts');
const vfs = pdfFonts?.pdfMake?.vfs ?? pdfFonts?.default?.pdfMake?.vfs ?? pdfFonts;
/* eslint-disable @typescript-eslint/no-explicit-any */
let PdfPrinter: any;
try {
  PdfPrinter = require('pdfmake/default');
} catch {
  PdfPrinter = require('pdfmake');
}
if (typeof PdfPrinter !== 'function' && PdfPrinter?.default) PdfPrinter = PdfPrinter.default;

// pdfkit принимает Buffer — декодируем base64 из vfs pdfmake.
const ttf = (key: string): Buffer => Buffer.from(vfs[key], 'base64');

const printer: any = new PdfPrinter({
  Roboto: {
    normal: ttf('Roboto-Regular.ttf'),
    bold: ttf('Roboto-Medium.ttf'),
    italics: ttf('Roboto-Italic.ttf'),
    bolditalics: ttf('Roboto-MediumItalic.ttf'),
  },
});

const DATE_FMT = new Intl.DateTimeFormat('ru-RU', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

type FullOrder = Order & { items: OrderItem[] };

export function buildInvoicePdf(order: FullOrder): Promise<Buffer> {
  const date = DATE_FMT.format(order.invoiceIssuedAt ?? new Date());
  const matched = order.items.filter((i) => i.status === 'MATCHED');
  const pending = order.items.filter((i) => i.status === 'PENDING');
  const total = orderTotalKopecks(order.items);

  const rows: unknown[][] = matched.map((item, idx) => [
    String(idx + 1),
    { text: item.supplierName ?? item.clientName, margin: [0, 3, 6, 3] },
    { text: `${item.quantity} ${item.unit}`, alignment: 'right' },
    {
      text: item.unitPriceKopecks != null ? formatKopecks(item.unitPriceKopecks) : '—',
      alignment: 'right',
    },
    {
      text: item.lineTotalKopecks != null ? formatKopecks(item.lineTotalKopecks) : '—',
      alignment: 'right',
    },
  ]);

  const docDefinition: object = {
    pageSize: 'A4',
    pageMargins: [40, 50, 40, 50],
    defaultStyle: { font: 'Roboto', fontSize: 9.5, lineHeight: 1.25 },
    content: [
      {
        columns: [
          {
            width: '*',
            stack: [
              { text: 'СЧЁТ НА ОПЛАТУ', style: 'title' },
              {
                text: `№ DEMO-${order.id} от ${date}`,
                fontSize: 11,
                margin: [0, 4, 0, 0],
              },
            ],
          },
          {
            width: 'auto',
            text: [
              { text: `Заявка № ${order.id}\n`, fontSize: 9 },
              { text: 'Учебный счёт. Не для реальных платежей.', fontSize: 8, color: '#b91c1c' },
            ],
            alignment: 'right',
          },
        ],
      },
      {
        columns: [
          {
            width: '*',
            stack: [
              { text: 'Поставщик', style: 'sectionLabel' },
              { text: order.supplierName, bold: true },
              {
                text: 'Банковские реквизиты не указаны: документ учебный.',
                fontSize: 8.5,
                color: '#555555',
                margin: [0, 2, 0, 0],
              },
            ],
          },
          {
            width: '*',
            stack: [
              { text: 'Плательщик', style: 'sectionLabel' },
              { text: order.payerName, bold: true },
              { text: `ИНН ${order.payerInn} / КПП ${order.payerKpp}`, margin: [0, 2, 0, 0] },
              { text: order.payerAddress, margin: [0, 2, 0, 0] },
              { text: order.payerEmail, margin: [0, 2, 0, 0] },
            ],
          },
        ],
        margin: [0, 14, 0, 0],
      },
      {
        table: {
          headerRows: 1,
          widths: [24, '*', 60, 70, 75],
          body: [
            [
              { text: '№', style: 'tableHeader' },
              { text: 'Товар поставщика', style: 'tableHeader' },
              { text: 'Кол-во', style: 'tableHeader', alignment: 'right' },
              { text: 'Цена, ₽', style: 'tableHeader', alignment: 'right' },
              { text: 'Сумма, ₽', style: 'tableHeader', alignment: 'right' },
            ],
            ...rows,
            [
              {
                colSpan: 4,
                text: 'ИТОГО к оплате:',
                alignment: 'right',
                bold: true,
                fillColor: '#f1f5f9',
              },
              // Ячейки под span заполняются pdfmake автоматически;
              // итог должен стоять на последнем индексе строки.
              null,
              null,
              null,
              {
                text: formatKopecks(total) + ' ₽',
                bold: true,
                fillColor: '#f1f5f9',
                alignment: 'right',
              },
            ],
          ],
        },
        layout: {
          fillColor: () => '#ffffff',
          hLineColor: () => '#d4d4d8',
          hLineWidth: () => 0.6,
          vLineWidth: () => 0,
        },
        margin: [0, 14, 0, 0],
      },
      ...(pending.length
        ? [
            {
              text:
                `В счёте учтены ${matched.length} из ${order.items.length} позиций. ` +
                'Позиции в подборе не включены; при их согласовании счёт будет дополнен.',
              fontSize: 8.5,
              color: '#555555',
              margin: [0, 8, 0, 0],
            },
          ]
        : []),
      {
        text: 'Срок отгрузки: до 7 рабочих дней после оплаты.',
        fontSize: 8.5,
        color: '#555555',
        margin: [0, 4, 0, 0],
      },
      {
        text: 'Документ сформирован автоматически демо-кабинетом покупателя.',
        fontSize: 8,
        color: '#999999',
        margin: [0, 24, 0, 0],
      },
    ],
    styles: {
      title: { fontSize: 17, bold: true },
      sectionLabel: { fontSize: 8.5, color: '#555555', margin: [0, 0, 0, 2] },
      tableHeader: { fontSize: 9, bold: true, fillColor: '#e2e8f0' },
    },
  };

  const stream = printer.createPdfKitDocument(docDefinition);
  const chunks: Buffer[] = [];
  stream.on('data', (chunk: Buffer) => chunks.push(chunk));
  return new Promise<Buffer>((resolve, reject) => {
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
    stream.end();
  });
}