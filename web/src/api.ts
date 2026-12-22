import type { OrderDetailDto, OrderSummaryDto } from './types';

async function http<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  });
  if (!res.ok) {
    let message = `Ошибка ${res.status}`;
    try {
      const body = await res.json();
      if (body.error) message = body.error;
    } catch {
      /* пустое тело */
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export const api = {
  listOrders: () => http<OrderSummaryDto[]>('/api/orders'),

  getOrder: (number: string) => http<OrderDetailDto>(`/api/orders/${number}`),

  confirmOrder: (number: string) =>
    http<OrderDetailDto>(`/api/orders/${number}/confirm`, { method: 'POST' }),

  invoiceUrl: (number: string) => `/api/orders/${number}/invoice.pdf`,

  // ── Админ-API (требует токен) ───────────────────────────────────────────
  adminPatchOrder: (number: string, token: string, body: Record<string, unknown>) =>
    http<OrderDetailDto>(`/api/admin/orders/${number}`, {
      method: 'PATCH',
      headers: { 'x-admin-token': token },
      body: JSON.stringify(body),
    }),

  adminPatchItem: (itemId: number, token: string, body: Record<string, unknown>) =>
    http<OrderDetailDto>(`/api/admin/items/${itemId}`, {
      method: 'PATCH',
      headers: { 'x-admin-token': token },
      body: JSON.stringify(body),
    }),
};