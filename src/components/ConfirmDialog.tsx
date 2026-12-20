import { AlertTriangle, X } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#17202E]/45 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-fade-in"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onClick={onCancel}
    >
      <div
        className="bg-white border border-[#E5E8EE] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_80px_rgba(23,32,46,0.2)] w-full sm:max-w-md p-6 space-y-4 animate-slide-up pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-[#D5DAE3] rounded-full mx-auto sm:hidden -mt-1 mb-2" />
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                destructive ? 'bg-[#FEF2F2] text-[#B91C1C]' : 'bg-[#EEF3F8] text-[#1F4E79]'
              }`}
            >
              <AlertTriangle className="w-5 h-5" strokeWidth={1.8} />
            </span>
            <div>
              <h3 id="confirm-dialog-title" className="font-display text-base font-semibold text-[#17202E]">
                {title}
              </h3>
              <p id="confirm-dialog-desc" className="text-sm text-[#647082] mt-1 leading-relaxed">
                {message}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close"
            className="min-w-[40px] min-h-[40px] -m-2 flex items-center justify-center rounded-xl text-[#647082] hover:bg-[#F5F6F8] hover:text-[#17202E] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[44px] px-4 py-2.5 border border-[#D5DAE3] bg-white hover:bg-[#F5F6F8] text-[#17202E] text-sm font-medium rounded-xl transition-colors"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`min-h-[44px] px-5 py-2.5 text-white text-sm font-medium rounded-xl transition-colors ${
              destructive ? 'bg-[#B91C1C] hover:bg-[#991B1B]' : 'bg-[#1F4E79] hover:bg-[#173B5C]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
