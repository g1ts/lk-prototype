import { useEffect, useState } from 'react';
import { useAppStore } from '../store';
import { PROCESSING_FLOW, PROCESSING_META, type ProcessingStatus } from '../statuses';
import { formatMoney, parsePriceToKopecks } from '../format';
import type { ItemDto } from '../types';

/**
 * Админ-панель прототипа: переключение статусов и правка данных,
 * чтобы демонстрировать, как интерфейс кабинета реагирует на изменения.
 * Авторизация — простейший токен (в README описано, как было бы в бою).
 */
export default function AdminPage() {
  const {
    orders,
    order,
    orderLoading,
    loadOrders,
    loadOrder,
    patchOrder,
    patchItem,
    adminToken,
    setAdminToken,
    adminError,
  } = useAppStore();
  const [selected, setSelected] = useState<string>('');

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  useEffect(() => {
    if (selected) void loadOrder(selected);
  }, [selected, loadOrder]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Админ-панель</h1>
        <p className="mt-1 text-sm text-slate-500">
          Демонстрация управления заявкой со стороны компании: статусы обработки, оплата и
          подбор позиций. Изменения сразу видны в{' '}
          <a href={`/orders/${order?.id ?? selected}`} className="text-blue-600 underline">
            кабинете покупателя
          </a>
          .
        </p>
      </div>

      {/* Токен и выбор заявки */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="grid gap-4 md:grid-cols-2">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Админ-токен</span>
            <input
              value={adminToken}
              onChange={(e) => setAdminToken(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:border-blue-500 focus:outline-none"
              placeholder="demo-admin"
            />
            <span className="mt-1 block text-xs text-slate-400">
              По умолчанию: demo-admin (env ADMIN_TOKEN на сервере)
            </span>
          </label>
          <label className="block text-sm">
            <span className="mb-1 block font-medium">Заявка</span>
            <select
              value={selected}
              onChange={(e) => setSelected(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 focus:border-blue-500 focus:outline-none"
            >
              <option value="">— выберите заявку —</option>
              {orders.map((o) => (
                <option key={o.id} value={o.id}>
                  № {o.id} · {PROCESSING_META[o.processingStatus as ProcessingStatus]?.short} ·{' '}
                  {formatMoney(o.estimatedTotalKopecks)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {adminError && (
          <p className="mt-3 rounded-xl bg-rose-50 p-3 text-sm text-rose-700 ring-1 ring-inset ring-rose-100">
            {adminError}
          </p>
        )}
      </section>

      {!selected && (
        <p className="py-10 text-center text-slate-400">Выберите заявку, чтобы управлять ею.</p>
      )}

      {selected && orderLoading && !order && (
        <div className="py-10 text-center text-slate-400">Загрузка…</div>
      )}

      {selected && order && (
        <>
          {/* Статусы */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">
              Статусы заявки № {order.id}
            </h2>

            <div className="mb-1 text-sm font-medium text-slate-500">Обработка</div>
            <div className="flex flex-wrap gap-2">
              {PROCESSING_FLOW.map((status) => {
                const active = order.processingStatus === status;
                return (
                  <button
                    key={status}
                    disabled={active}
                    onClick={() => void patchOrder(order.id, { processingStatus: status })}
                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      active
                        ? 'cursor-default bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-700'
                    }`}
                    title={
                      active
                        ? 'Текущий статус'
                        : 'Допустимы только пошаговые переходы (сервер проверяет)'
                    }
                  >
                    {PROCESSING_META[status].short}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Сервер разрешает только последовательные переходы; «Отгрузка» — только при оплаченном
              счёте.
            </p>

            <div className="mb-1 mt-5 text-sm font-medium text-slate-500">Оплата</div>
            <div className="flex flex-wrap gap-2">
              {(['UNPAID', 'PAID'] as const).map((status) => {
                const active = order.paymentStatus === status;
                return (
                  <button
                    key={status}
                    disabled={active}
                    onClick={() => void patchOrder(order.id, { paymentStatus: status })}
                    className={`rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                      active
                        ? 'cursor-default bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                    }`}
                  >
                    {status === 'PAID' ? 'Оплачен' : 'Не оплачен'}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Позиции */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold">Позиции</h2>
            <ul className="space-y-4">
              {order.items.map((item) => (
                <AdminItemRow
                  key={item.id}
                  item={item}
                  onSave={(body) => patchItem(item.id, body)}
                />
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}

function AdminItemRow({
  item,
  onSave,
}: {
  item: ItemDto;
  onSave: (body: Record<string, unknown>) => Promise<void>;
}) {
  const pending = item.status === 'PENDING';
  const [supplierName, setSupplierName] = useState(item.supplierName ?? '');
  const [sku, setSku] = useState(item.supplierSku ?? '');
  const [priceRub, setPriceRub] = useState(
    item.unitPriceKopecks != null ? String(item.unitPriceKopecks / 100) : '',
  );
  const [saving, setSaving] = useState(false);

  async function match() {
    setSaving(true);
    await onSave({
      supplierName: supplierName || null,
      supplierSku: sku || null,
      unitPriceKopecks: parsePriceToKopecks(priceRub),
      shippingEta: '2-3 рабочих дня после оплаты',
      status: 'MATCHED',
    });
    setSaving(false);
  }

  async function updatePrice() {
    setSaving(true);
    await onSave({ unitPriceKopecks: parsePriceToKopecks(priceRub) });
    setSaving(false);
  }

  return (
    <li className={`rounded-xl border p-4 ${pending ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200'}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <div className="text-sm font-medium">
            {item.position}. {item.clientName}
          </div>
          <div className="text-xs text-slate-500">
            {item.quantity} {item.unit} ·{' '}
            {pending ? (
              <span className="font-medium text-amber-700">ожидает подбора</span>
            ) : (
              <>
                {formatMoney(item.unitPriceKopecks)} · {formatMoney(item.lineTotalKopecks)}
              </>
            )}
          </div>
        </div>
      </div>

      {pending ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <input
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
            placeholder="Товар поставщика *"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
          />
          <input
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            placeholder="Артикул"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
          />
          <input
            value={priceRub}
            onChange={(e) => setPriceRub(e.target.value)}
            placeholder="Цена, ₽ *"
            inputMode="decimal"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            onClick={match}
            disabled={saving || !supplierName || parsePriceToKopecks(priceRub) == null}
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-40 sm:col-span-3 sm:w-fit"
          >
            {saving ? 'Сохраняем…' : 'Отметить подобранной'}
          </button>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">Цена, ₽:</span>
          <input
            value={priceRub}
            onChange={(e) => setPriceRub(e.target.value)}
            inputMode="decimal"
            className="w-32 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-blue-500 focus:outline-none"
          />
          <button
            onClick={updatePrice}
            disabled={
              saving ||
              parsePriceToKopecks(priceRub) == null ||
              parsePriceToKopecks(priceRub) === item.unitPriceKopecks
            }
            className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-600 transition hover:bg-blue-50 hover:text-blue-700 disabled:opacity-40"
          >
            Применить
          </button>
          <span className="text-xs text-slate-400">сумма пересчитается автоматически</span>
        </div>
      )}
    </li>
  );
}