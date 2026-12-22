// DTO, совпадающие с API сервера (server/src/serialize.ts).

export type ItemStatus = 'PENDING' | 'MATCHED';

export type ItemDto = {
  id: number;
  position: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: ItemStatus;
};

export type EventDto = {
  id: number;
  at: string;
  processingStatus: string | null;
  paymentStatus: string | null;
  note: string | null;
  actor: string;
};

export type OrderSummaryDto = {
  id: string;
  createdAt: string;
  processingStatus: string;
  paymentStatus: string;
  payerName: string;
  itemCount: number;
  matchedCount: number;
  estimatedTotalKopecks: number;
  hasPending: boolean;
};

export type OrderDetailDto = OrderSummaryDto & {
  invoiceIssuedAt: string | null;
  payer: {
    name: string;
    inn: string;
    kpp: string;
    address: string;
    email: string;
  };
  supplierName: string;
  items: ItemDto[];
  events: EventDto[];
};