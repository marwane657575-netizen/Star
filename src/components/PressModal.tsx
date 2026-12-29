import { Mic } from 'lucide-react';
import { PressEvent, PressEventOption } from '../types/game';

interface PressModalProps {
  event: PressEvent;
  onSelect: (option: PressEventOption) => void;
}

export function PressModal({ event, onSelect }: PressModalProps) {
  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#131A22] border border-white/[0.14] rounded-2xl max-w-lg w-full p-6 space-y-5 animate-scale-pop">
        <div className="flex items-center gap-2.5 text-amber-400 text-xs font-semibold">
          <Mic className="w-4 h-4" />
          <span>{event.source}</span>
        </div>

        <div>
          <h3 className="font-display text-2xl font-bold text-white">{event.title}</h3>
          <p className="text-sm text-slate-300 mt-2 leading-relaxed">{event.prompt}</p>
        </div>

        <div className="space-y-2.5">
          {event.options.map((opt, i) => (
            <button
              key={i}
              onClick={() => onSelect(opt)}
              className="w-full p-4 rounded-xl bg-[#0B0F14] border border-white/[0.1] hover:border-emerald-500 text-right transition-colors cursor-pointer"
            >
              <div className="font-semibold text-sm text-white">{opt.label}</div>
              <div className="text-xs text-slate-400 mt-1">{opt.sublabel}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
