import { X } from 'lucide-react';

interface ToastBarProps {
  messages: { id: string; text: string }[];
  onDismiss: (id: string) => void;
}

export function ToastBar({ messages, onDismiss }: ToastBarProps) {
  if (messages.length === 0) return null;
  return (
    <div className="fixed bottom-5 left-5 z-50 flex flex-col gap-2 max-w-sm">
      {messages.map((m) => (
        <div
          key={m.id}
          className="animate-fade-in-up bg-[#1A232E] border border-emerald-500/40 text-slate-100 px-4 py-3 rounded-xl shadow-xl flex items-center justify-between gap-3 text-sm"
        >
          <span>{m.text}</span>
          <button
            onClick={() => onDismiss(m.id)}
            className="text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="إغلاق الإشعار"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
