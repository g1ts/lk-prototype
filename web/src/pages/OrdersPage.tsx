import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '../store';
import { ProcessingBadge, PaymentBadge } from '../components/StatusBadge';
import { formatMoney, formatDate, plural } from '../format';

export default function OrdersPage() {
  const { orders, ordersLoading, loadOrders } = useAppStore();

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Мои заявки</h1>
        <p className="mt-1 text-sm text-slate-500">
          Отслеживайте обработку заявок и скачивайте счета.
        </p>
      </div>

      {ordersLoading && orders.length === 0 ? (
        <div className="py-20 text-center text-slate-400">Загрузка…</div>
      ) : (
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id}>
              <Link
                to={`/orders/${order.id}`}
                className="block rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-blue-300 hover:shadow md:p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-lg font-semibold">Заявка № {order.id}</span>
                      <ProcessingBadge status={order.processingStatus} short />
                      <PaymentBadge status={order.paymentStatus} />
                    </div>
                    <div className="mt-1 text-sm text-slate-500">
                      от {formatDate(order.createdAt)} · {order.payerName}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">
                      {formatMoney(order.estimatedTotalKopecks)}
                    </div>
                    <div className="text-xs text-slate-400">
                      {order.hasPending
                        ? `${order.matchedCount} из ${order.itemCount} ${plural(order.itemCount, 'позиция', 'позиции', 'позиций')} подсчитано`
                        : `все ${order.itemCount} ${plural(order.itemCount, 'позиция', 'позиции', 'позиций')}`}
                    </div>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-6 rounded-xl bg-blue-50 p-4 text-sm text-blue-800 ring-1 ring-inset ring-blue-100">
        Демо: заявки созданы в разных состояниях обработки, чтобы можно было посмотреть, как
        меняется интерфейс. Состояния также можно переключить в{' '}
        <Link to="/admin" className="font-medium underline">админ-панели</Link>.
      </p>
    </div>
  );
}