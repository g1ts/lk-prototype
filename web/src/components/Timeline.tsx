import type { OrderDetailDto } from '../types';
import { PROCESSING_FLOW, PROCESSING_META, type ProcessingStatus } from '../statuses';
import { formatDateTime } from '../format';

/**
 * Таймлайн обработки заявки.
 * Отдельно от него показывается статус оплаты — это разные сущности.
 */
export function Timeline({ order }: { order: OrderDetailDto }) {
  const currentIndex = PROCESSING_FLOW.indexOf(order.processingStatus as ProcessingStatus);

  // Дата перехода — из истории событий.
  const eventAt = (status: string): string | null => {
    const e = order.events.find((ev) => ev.processingStatus === status);
    return e ? formatDateTime(e.at) : null;
  };

  return (
    <ol className="relative space-y-0">
      {PROCESSING_FLOW.map((status, i) => {
        const meta = PROCESSING_META[status];
        const done = i < currentIndex;
        const current = i === currentIndex;
        const at = eventAt(status);

        return (
          <li key={status} className="relative flex gap-3 pb-5 last:pb-0">
            {/* Линия */}
            {i < PROCESSING_FLOW.length - 1 && (
              <span
                className={`absolute left-[11px] top-6 h-full w-0.5 ${done ? 'bg-emerald-400' : 'bg-slate-200'}`}
                aria-hidden
              />
            )}
            {/* Маркер */}
            <span
              className={`relative z-[1] mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ring-4 ring-white ${
                done
                  ? 'bg-emerald-500 text-white'
                  : current
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-200 text-slate-400'
              }`}
            >
              {done ? '✓' : i + 1}
            </span>
            <div className="min-w-0 pt-0.5">
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span
                  className={`text-sm font-medium ${
                    current ? 'text-blue-700' : done ? 'text-slate-700' : 'text-slate-400'
                  }`}
                >
                  {meta.short}
                </span>
                {current && (
                  <span className="rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                    Сейчас
                  </span>
                )}
                {at && <span className="text-xs text-slate-400">{at}</span>}
              </div>
              {current && (
                <p className="mt-1 text-sm text-slate-600">{meta.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}