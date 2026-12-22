import type { Order, OrderItem, OrderEvent } from '@prisma/client';
import { orderTotalKopecks } from './money.js';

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
  status: 'PENDING' | 'MATCHED';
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

export function toItemDto(item: OrderItem): ItemDto {
  return {
    id: item.id,
    position: item.position,
    clientName: item.clientName,
    supplierName: item.supplierName,
    supplierSku: item.supplierSku,
    quantity: item.quantity,
    unit: item.unit,
    unitPriceKopecks: item.unitPriceKopecks,
    lineTotalKopecks: item.lineTotalKopecks,
    shippingEta: item.shippingEta,
    status: item.status,
  };
}

export function toEventDto(event: OrderEvent): EventDto {
  return {
    id: event.id,
    at: event.at.toISOString(),
    processingStatus: event.processingStatus,
    paymentStatus: event.paymentStatus,
    note: event.note,
    actor: event.actor,
  };
}

export function toSummaryDto(
  order: Order & { items: OrderItem[] },
): OrderSummaryDto {
  const matchedCount = order.items.filter((i) => i.status === 'MATCHED').length;
  return {
    id: order.id,
    createdAt: order.createdAt.toISOString(),
    processingStatus: order.processingStatus,
    paymentStatus: order.paymentStatus,
    payerName: order.payerName,
    itemCount: order.items.length,
    matchedCount,
    estimatedTotalKopecks: orderTotalKopecks(order.items),
    hasPending: matchedCount < order.items.length,
  };
}

export function toDetailDto(order: Order & { items: OrderItem[]; events: OrderEvent[] }): OrderDetailDto {
  const matchedCount = order.items.filter((i) => i.status === 'MATCHED').length;
  return {
    id: order.id,
    createdAt: order.createdAt.toISOString(),
    invoiceIssuedAt: order.invoiceIssuedAt?.toISOString() ?? null,
    processingStatus: order.processingStatus,
    paymentStatus: order.paymentStatus,
    payerName: order.payerName,
    itemCount: order.items.length,
    matchedCount,
    estimatedTotalKopecks: orderTotalKopecks(order.items),
    hasPending: matchedCount < order.items.length,
    payer: {
      name: order.payerName,
      inn: order.payerInn,
      kpp: order.payerKpp,
      address: order.payerAddress,
      email: order.payerEmail,
    },
    supplierName: order.supplierName,
    items: [...order.items].sort((a, b) => a.position - b.position).map(toItemDto),
    events: [...order.events].sort((a, b) => a.at.getTime() - b.at.getTime()).map(toEventDto),
  };
}