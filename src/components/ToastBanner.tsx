import { CheckCircle2, Sparkles, X } from 'lucide-react';
import { useOpenSeat } from '../context/OpenSeatContext';

export function ToastBanner() {
  const { toasts, dismissToast } = useOpenSeat();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-4 z-50 flex flex-col items-center gap-2 md:inset-x-auto md:right-6 md:top-6 md:items-end"
    >
      {toasts.map((toast) => {
        const isSeated = toast.tone === 'seated';
        const isTerracotta = toast.tone === 'terracotta';

        return (
          <div
            key={toast.id}
            role="status"
            className={`toast-enter pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-2xl border px-4 py-3 shadow-lg backdrop-blur-sm ${
              isSeated
                ? 'border-sage/30 bg-sage-soft text-charcoal'
                : isTerracotta
                  ? 'border-terracotta/30 bg-card text-charcoal'
                  : 'border-sand bg-card text-charcoal'
            }`}
          >
            <div
              className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                isSeated
                  ? 'bg-sage text-white'
                  : isTerracotta
                    ? 'bg-terracotta-soft text-terracotta'
                    : 'bg-sand-soft text-charcoal-muted'
              }`}
            >
              {isSeated ? (
                <CheckCircle2 className="h-4 w-4" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-charcoal">
                {toast.title}
              </p>
              {toast.subtitle && (
                <p className="mt-0.5 text-xs leading-relaxed text-charcoal-muted">
                  {toast.subtitle}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-lg p-1 text-charcoal-muted transition-colors hover:bg-sand-soft hover:text-charcoal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
