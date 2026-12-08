import { Bookmark, Send, Calendar, CheckCircle2, XCircle } from 'lucide-react';

const STATUS_META = {
  Wishlist: {
    icon: Bookmark,
    className: 'text-slate-600',
  },
  Applied: {
    icon: Send,
    className: 'text-blue-700',
  },
  Interview: {
    icon: Calendar,
    className: 'text-amber-700',
  },
  Offer: {
    icon: CheckCircle2,
    className: 'text-emerald-700',
  },
  Rejected: {
    icon: XCircle,
    className: 'text-rose-700',
  },
};

export default function StatusBadge({ status }) {
  const meta = STATUS_META[status] || STATUS_META.Wishlist;
  const Icon = meta.icon;

  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${meta.className}`}>
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
