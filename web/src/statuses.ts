// Пользовательские названия статусов и описания "что происходит".
// Зеркалит server/src/statuses.ts.

export type ProcessingStatus =
  | 'RECEIVED'
  | 'MATCHING'
  | 'AWAITING_CONFIRMATION'
  | 'INVOICE_ISSUED'
  | 'SHIPPING'
  | 'COMPLETED';

export const PROCESSING_FLOW: ProcessingStatus[] = [
  'RECEIVED',
  'MATCHING',
  'AWAITING_CONFIRMATION',
  'INVOICE_ISSUED',
  'SHIPPING',
  'COMPLETED',
];

type Meta = {
  label: string;
  short: string;
  description: string;
  /** Требует ли этап действия покупателя. */
  buyerAction?: 'confirm' | 'pay';
  tone: 'neutral' | 'progress' | 'action' | 'success';
};

export const PROCESSING_META: Record<ProcessingStatus, Meta> = {
  RECEIVED: {
    label: 'Заявка принята',
    short: 'Принята',
    description:
      'Мы получили вашу заявку и передали её менеджеру. Обычно обработка начинается в течение рабочего дня.',
    tone: 'neutral',
  },
  MATCHING: {
    label: 'Подбор товаров',
    short: 'Подбор',
    description:
      'Менеджер подбирает товары поставщиков по вашим позициям. Пока часть позиций не выбрана, итоговая сумма может измениться.',
    tone: 'progress',
  },
  AWAITING_CONFIRMATION: {
    label: 'Предложение готово — ждём вашего подтверждения',
    short: 'Предложение готово',
    description:
      'Предложение по вашей заявке готово: товары и цены согласованы. Проверьте их и подтвердите — после этого мы выставим счёт.',
    buyerAction: 'confirm',
    tone: 'action',
  },
  INVOICE_ISSUED: {
    label: 'Счёт выставлен',
    short: 'Счёт выставлен',
    description:
      'Счёт готов — скачайте его и оплатите. После поступления оплаты мы приступим к отгрузке.',
    buyerAction: 'pay',
    tone: 'action',
  },
  SHIPPING: {
    label: 'Отгрузка',
    short: 'Отгрузка',
    description: 'Заказ оплачен и собран. Мы передали его в доставку и сообщим, когда он приедет.',
    tone: 'progress',
  },
  COMPLETED: {
    label: 'Заявка завершена',
    short: 'Завершена',
    description: 'Заказ доставлен. Спасибо, что выбрали нас!',
    tone: 'success',
  },
};

export const PAYMENT_META: Record<string, { label: string; description: string }> = {
  UNPAID: {
    label: 'Не оплачен',
    description: 'Оплата по счёту ещё не поступила.',
  },
  PAID: {
    label: 'Оплачен',
    description: 'Оплата получена — заказ передают в отгрузку.',
  },
};