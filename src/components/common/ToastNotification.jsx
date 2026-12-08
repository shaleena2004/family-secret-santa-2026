import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export function ToastNotification({ toast, onClose }) {
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          className="fixed bottom-5 right-5 z-50 max-w-sm"
          role="status"
        >
          <div
            className={`flex items-start gap-3 rounded-2xl border px-4 py-3.5 shadow-festive ${
              toast.type === 'error'
                ? 'border-crimson-300 bg-crimson-50 text-crimson-950'
                : 'border-forest-200 bg-forest-900 text-cream-50'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-crimson-700" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-champagne-300" />
            )}
            <p className="text-sm font-medium leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close notification"
              className="rounded p-0.5 opacity-75 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
