import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAppStore } from '../store';
import { api } from '../api';
import { Timeline } from '../components/Timeline';
import { ItemsList } from '../components/ItemsList';
import { ProcessingBadge, PaymentBadge } from '../components/StatusBadge';
import { PROCESSING_META, PAYMENT_META, type ProcessingStatus } from '../statuses';
import { formatMoney, formatDate, plural } from '../format';

export default function OrderPage() {
  const { number = '' } = useParams();
  const { order, orderLoading, orderError, loadOrder, confirmOrder } = useAppStore();
  const [confirming, setConfirming] = useState(false);
  const [confirmError, setConfirmError] = useState<string | null>(null);

  useEffect(() => {
    void loadOrder(number);
  }, [number, loadOrder]);

  if (orderLoading && !order) {
    return <div className="py-20 text-center text-slate-400">Загрузка…</div>;
  }
  if (orderError) {
    return (
      <div className="py-20 text-center">
        <p className="text-rose-600">{orderError}</p>
        <Link to="/" className="mt-2 inline-block text-blue-600 underline">К списку заявок</Link>
      </div>
    );
  }
  if (!order) return null;

  const meta = PROCESSING_META[order.processingStatus as ProcessingStatus];
  const pendingCount = order.itemCount - order.matchedCount;
  const invoiceReady =
    order.processingStatus === 'INVOICE_ISSUED' ||
    order.processingStatus === 'SHIPPING' ||
    order.processingStatus === 'COMPLETED';

  async function onConfirm() {
    setConfirming(true);
    setConfirmError(null);
    try {
      await confirmOrder(number);
    } catch (e) {
      setConfirmError(e instanceof Error ? e.message : 'Ошибка');
    } finally {
      setConfirming(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Шапка заявки */}
      <div>
        <Link to="/" className="text-sm text-blue-600 hover:underline">← Все заявки</Link>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2">
          <h1 className="text-2xl font-bold">Заявка № {order.id}</h1>
          <ProcessingBadge status={order.processingStatus} short />
          <PaymentBadge status={order.paymentStatus} />
        </div>
        <p className="mt-1 text-sm text-slate-500">
          от {formatDate(order.createdAt)} · {order.supplierName}
        </p>
      </div>

      {/* Текущий статус + действие покупателя */}
      <section
        className={`rounded-2xl border p-5 shadow-sm ${
          meta.tone === 'action'
            ? 'border-amber-200 bg-amber-50'
            : meta.tone === 'success'
              ? 'border-emerald-200 bg-emerald-50'
              : 'border-slate-200 bg-white'
        }`}
      >
        <h2 className="text-lg font-semibold">{meta.label}</h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-600">{meta.description}</p>

        {meta.buyerAction === 'confirm' && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <button
              onClick={onConfirm}
              disabled={confirming}
              className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-50"
            >
              {confirming ? 'Подтверждаем…' : 'Подтвердить предложение'}
            </button>
            <span className="text-xs text-slate-500">
              После подтверждения мы выставим счёт на оплату.
            </span>
          </div>
        )}
        {confirmError && <p className="mt-2 text-sm text-rose-600">{confirmError}</p>}

        {meta.buyerAction === 'pay' && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {invoiceReady && (
              <a
                href={api.invoiceUrl(order.id)}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                Скачать счёт (PDF)
              </a>
            )}
            <span className="text-xs text-slate-500">
              {PAYMENT_META[order.paymentStatus]?.description}
            </span>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Позиции */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-semibold">
              Позиции заявки{' '}
              <span className="text-sm font-normal text-slate-400">
                ({order.matchedCount} из {order.itemCount} подобрано)
              </span>
            </h2>
          </div>
          <ItemsList items={order.items} />

          {/* Итог */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 ring-1 ring-inset ring-slate-200">
            <div>
              <div className="text-sm text-slate-500">
                Итого по подобранным позициям
                {order.hasPending && ` (${order.matchedCount} из ${order.itemCount})`}
              </div>
              <div className="text-2xl font-bold">{formatMoney(order.estimatedTotalKopecks)}</div>
            </div>
            {invoiceReady ? (
              <a
                href={api.invoiceUrl(order.id)}
                className="rounded-xl border border-blue-200 bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
              >
                Скачать счёт (PDF)
              </a>
            ) : (
              <span className="text-xs text-slate-400">Счёт будет доступен после подтверждения предложения</span>
            )}
          </div>

          {order.hasPending && (
            <p className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-800 ring-1 ring-inset ring-amber-100">
              {pendingCount === 1
                ? '1 позиция ещё не выбрана — итог может увеличиться.'
                : `${pendingCount} ${plural(pendingCount, 'позиция', 'позиции', 'позиций')} ещё не выбрано — итог может увеличиться.`}{' '}
              Как только менеджер подберёт товары, мы пришлём обновлённое предложение.
            </p>
          )}
        </section>

        {/* Правая колонка: статусы, оплата, реквизиты */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Обработка заявки</h2>
            <Timeline order={order} />
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 text-lg font-semibold">Оплата</h2>
            <PaymentBadge status={order.paymentStatus} />
            <p className="mt-2 text-sm text-slate-500">
              {PAYMENT_META[order.paymentStatus]?.description}
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Статус оплаты независим от обработки заявки: счёт может быть выставлен, а оплата
              поступить позже.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-3 text-lg font-semibold">Реквизиты плательщика</h2>
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs text-slate-400">Наименование</dt>
                <dd className="font-medium">{order.payer.name}</dd>
              </div>
              <div className="flex gap-6">
                <div>
                  <dt className="text-xs text-slate-400">ИНН</dt>
                  <dd className="font-mono">{order.payer.inn}</dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-400">КПП</dt>
                  <dd className="font-mono">{order.payer.kpp}</dd>
                </div>
              </div>
              <div>
                <dt className="text-xs text-slate-400">Адрес</dt>
                <dd>{order.payer.address}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400">E-mail</dt>
                <dd>{order.payer.email}</dd>
              </div>
            </dl>
            <p className="mt-3 rounded-lg bg-slate-50 p-2 text-xs text-slate-400">
              Учебные реквизиты. Не для реальных платежей.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}