import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'error' | 'info';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const isError = toast.tone === 'error';
  const isSuccess = toast.tone !== 'error' && toast.tone !== 'info';

  return (
    <div
      className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[80] w-[calc(100%-2rem)] max-w-md animate-slide-up pointer-events-auto"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-[0_16px_48px_rgba(23,32,46,0.18)] border text-xs sm:text-sm font-medium ${
          isError
            ? 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
            : isSuccess
              ? 'bg-[#17202E] border-[#253247] text-white'
              : 'bg-white border-[#E5E8EE] text-[#17202E]'
        }`}
      >
        {isError ? (
          <AlertCircle className="w-4 h-4 shrink-0" />
        ) : (
          <CheckCircle2 className={`w-4 h-4 shrink-0 ${isSuccess ? 'text-[#8EC9B2]' : 'text-[#1F4E79]'}`} />
        )}
        <span className="flex-1 leading-snug">{toast.text}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="p-1 rounded-lg opacity-75 hover:opacity-100 transition-opacity shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
