import { PROCESSING_META, PAYMENT_META, type ProcessingStatus } from '../statuses';

const TONE_CLASSES: Record<string, string> = {
  neutral: 'bg-slate-100 text-slate-700 ring-slate-200',
  progress: 'bg-sky-50 text-sky-700 ring-sky-200',
  action: 'bg-amber-50 text-amber-800 ring-amber-200',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export function ProcessingBadge({ status, short = false }: { status: string; short?: boolean }) {
  const meta = PROCESSING_META[status as ProcessingStatus];
  if (!meta) return <span className="badge">{status}</span>;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${TONE_CLASSES[meta.tone]}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {short ? meta.short : meta.label.split(' — ')[0]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: string }) {
  const paid = status === 'PAID';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${
        paid ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-rose-50 text-rose-700 ring-rose-200'
      }`}
    >
      {paid ? '✓ ' : ''}
      {PAYMENT_META[status]?.label ?? status}
    </span>
  );
}