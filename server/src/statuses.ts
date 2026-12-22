// Единая модель статусов прототипа.
//
// Два независимых потока:
//  1) ProcessingStatus — этапы обработки заявки компанией (принята -> … -> завершена);
//  2) PaymentStatus    — состояние расчётов (независимо от обработки).
//
// Допустимые переходы обработки:
//   RECEIVED -> MATCHING -> AWAITING_CONFIRMATION -> INVOICE_ISSUED -> SHIPPING -> COMPLETED
// Переход INVOICE_ISSUED -> SHIPPING возможен только при оплаченном счёте.

export const PROCESSING_FLOW = [
  'RECEIVED',
  'MATCHING',
  'AWAITING_CONFIRMATION',
  'INVOICE_ISSUED',
  'SHIPPING',
  'COMPLETED',
] as const;

export type ProcessingStatus = (typeof PROCESSING_FLOW)[number];

export const PAYMENT_FLOW = ['UNPAID', 'PAID'] as const;
export type PaymentStatus = (typeof PAYMENT_FLOW)[number];

const NEXT: Record<ProcessingStatus, ProcessingStatus[]> = {
  RECEIVED: ['MATCHING'],
  MATCHING: ['AWAITING_CONFIRMATION'],
  AWAITING_CONFIRMATION: ['INVOICE_ISSUED'],
  INVOICE_ISSUED: ['SHIPPING'],
  SHIPPING: ['COMPLETED'],
  COMPLETED: [],
};

export function isProcessingStatus(value: string): value is ProcessingStatus {
  return (PROCESSING_FLOW as readonly string[]).includes(value);
}

export function isPaymentStatus(value: string): value is PaymentStatus {
  return (PAYMENT_FLOW as readonly string[]).includes(value);
}

export function canTransition(
  from: ProcessingStatus,
  to: ProcessingStatus,
  payment: PaymentStatus,
): { ok: true } | { ok: false; reason: string } {
  if (from === to) return { ok: true };
  if (!NEXT[from].includes(to)) {
    return { ok: false, reason: `Недопустимый переход: ${from} -> ${to}` };
  }
  if (from === 'INVOICE_ISSUED' && to === 'SHIPPING' && payment !== 'PAID') {
    return { ok: false, reason: 'Нельзя начать отгрузку до оплаты счёта' };
  }
  return { ok: true };
}