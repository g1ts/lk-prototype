import type { ItemDto } from '../types';
import { formatMoney } from '../format';

/**
 * Позиции заявки: исходное наименование клиента -> подобранный товар поставщика.
 * На широких экранах — таблица, на телефоне — карточки.
 */
export function ItemsList({ items }: { items: ItemDto[] }) {
  return (
    <>
      {/* Таблица — md и шире */}
      <div className="hidden md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wide text-slate-400">
              <th className="py-2 pr-2 font-medium w-8">№</th>
              <th className="py-2 pr-3 font-medium">Позиция заявки / Товар поставщика</th>
              <th className="py-2 pr-3 font-medium text-right whitespace-nowrap">Кол-во</th>
              <th className="py-2 pr-3 font-medium text-right whitespace-nowrap">Цена</th>
              <th className="py-2 pr-3 font-medium text-right whitespace-nowrap">Сумма</th>
              <th className="py-2 font-medium whitespace-nowrap">Отгрузка</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 align-top">
            {items.map((item) => (
              <ItemRow key={item.id} item={item} />
            ))}
          </tbody>
        </table>
      </div>

      {/* Карточки — мобильные */}
      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <ItemCard key={item.id} item={item} />
        ))}
      </ul>
    </>
  );
}

function PendingTag() {
  return (
    <span className="inline-flex items-center rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 ring-1 ring-inset ring-amber-200">
      Ожидает подбора
    </span>
  );
}

function ItemRow({ item }: { item: ItemDto }) {
  const pending = item.status === 'PENDING';
  return (
    <tr className={pending ? 'bg-amber-50/40' : undefined}>
      <td className="py-3 pr-2 text-slate-400">{item.position}</td>
      <td className="py-3 pr-3">
        <div className="font-medium text-slate-800">{item.clientName}</div>
        {pending ? (
          <div className="mt-1.5">
            <PendingTag />
            <p className="mt-1 text-xs text-slate-500">
              Менеджер подбирает аналог у поставщика. Позиция не включена в итоговую сумму.
            </p>
          </div>
        ) : (
          <div className="mt-1 text-xs text-slate-500">
            <span className="text-slate-400">Подобрано:</span> {item.supplierName}
            {item.supplierSku && (
              <span className="ml-2 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">
                {item.supplierSku}
              </span>
            )}
          </div>
        )}
      </td>
      <td className="py-3 pr-3 text-right whitespace-nowrap">
        {item.quantity} {item.unit}
      </td>
      <td className="py-3 pr-3 text-right whitespace-nowrap text-slate-600">
        {formatMoney(item.unitPriceKopecks)}
      </td>
      <td className="py-3 pr-3 text-right font-semibold whitespace-nowrap">
        {pending ? <span className="text-slate-300">—</span> : formatMoney(item.lineTotalKopecks)}
      </td>
      <td className="py-3 text-xs text-slate-500">{item.shippingEta ?? '—'}</td>
    </tr>
  );
}

function ItemCard({ item }: { item: ItemDto }) {
  const pending = item.status === 'PENDING';
  return (
    <li className={`rounded-xl border p-3 ${pending ? 'border-amber-200 bg-amber-50/40' : 'border-slate-200 bg-white'}`}>
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs text-slate-400">Позиция {item.position}</span>
        {pending && <PendingTag />}
      </div>
      <div className="mt-1 font-medium">{item.clientName}</div>
      {pending ? (
        <p className="mt-1 text-xs text-slate-500">
          Менеджер подбирает аналог у поставщика. Позиция не включена в итоговую сумму.
        </p>
      ) : (
        <div className="mt-1 text-xs text-slate-500">
          <span className="text-slate-400">Подобрано:</span> {item.supplierName}
          {item.supplierSku && <span className="ml-1 font-mono">({item.supplierSku})</span>}
        </div>
      )}
      <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
        <div className="flex justify-between border-t border-slate-100 pt-1">
          <dt className="text-slate-400">Кол-во</dt>
          <dd>{item.quantity} {item.unit}</dd>
        </div>
        <div className="flex justify-between border-t border-slate-100 pt-1">
          <dt className="text-slate-400">Цена</dt>
          <dd>{formatMoney(item.unitPriceKopecks)}</dd>
        </div>
        <div className="flex justify-between border-t border-slate-100 pt-1">
          <dt className="text-slate-400">Сумма</dt>
          <dd className="font-semibold">
            {pending ? '—' : formatMoney(item.lineTotalKopecks)}
          </dd>
        </div>
        <div className="flex justify-between border-t border-slate-100 pt-1">
          <dt className="text-slate-400">Отгрузка</dt>
          <dd className="text-right text-xs">{item.shippingEta ?? '—'}</dd>
        </div>
      </dl>
    </li>
  );
}