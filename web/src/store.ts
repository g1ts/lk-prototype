import { create } from 'zustand';
import { api } from './api';
import type { OrderDetailDto, OrderSummaryDto } from './types';

type AppState = {
  // Список заявок
  orders: OrderSummaryDto[];
  ordersLoading: boolean;
  loadOrders: () => Promise<void>;

  // Текущая карточка заявки
  order: OrderDetailDto | null;
  orderLoading: boolean;
  orderError: string | null;
  loadOrder: (number: string) => Promise<void>;
  confirmOrder: (number: string) => Promise<void>;

  // Админка
  adminToken: string;
  setAdminToken: (token: string) => void;
  adminError: string | null;
  patchOrder: (number: string, body: Record<string, unknown>) => Promise<void>;
  patchItem: (itemId: number, body: Record<string, unknown>) => Promise<void>;
};

const TOKEN_KEY = 'lk-admin-token';

export const useAppStore = create<AppState>((set, get) => ({
  orders: [],
  ordersLoading: false,
  async loadOrders() {
    set({ ordersLoading: true });
    try {
      const orders = await api.listOrders();
      set({ orders });
    } finally {
      set({ ordersLoading: false });
    }
  },

  order: null,
  orderLoading: false,
  orderError: null,
  async loadOrder(number) {
    set({ orderLoading: true, orderError: null });
    try {
      const order = await api.getOrder(number);
      set({ order });
    } catch (e) {
      set({ orderError: e instanceof Error ? e.message : 'Ошибка загрузки' });
    } finally {
      set({ orderLoading: false });
    }
  },
  async confirmOrder(number) {
    const order = await api.confirmOrder(number);
    set({ order });
    await get().loadOrders();
  },

  adminToken: localStorage.getItem(TOKEN_KEY) ?? 'demo-admin',
  setAdminToken(token) {
    localStorage.setItem(TOKEN_KEY, token);
    set({ adminToken: token });
  },
  adminError: null,
  async patchOrder(number, body) {
    set({ adminError: null });
    try {
      const order = await api.adminPatchOrder(number, get().adminToken, body);
      set({ order });
      await get().loadOrders();
    } catch (e) {
      set({ adminError: e instanceof Error ? e.message : 'Ошибка' });
    }
  },
  async patchItem(itemId, body) {
    set({ adminError: null });
    try {
      const order = await api.adminPatchItem(itemId, get().adminToken, body);
      set({ order });
      await get().loadOrders();
    } catch (e) {
      set({ adminError: e instanceof Error ? e.message : 'Ошибка' });
    }
  },
}));