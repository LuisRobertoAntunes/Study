'use client';

import React from 'react';
import { FaTrophy } from 'react-icons/fa';

interface CycleCompletionToastProps {
  title: string;
  body: string;
  onClose: () => void;
  onNavigate: () => void;
}

export default function CycleCompletionToast({ title, body, onClose, onNavigate }: CycleCompletionToastProps) {
  return (
    <div
      className="fixed bottom-4 right-4 z-[70] w-[min(398px,calc(100vw-2rem))] animate-achievement-in cursor-pointer"
      role="button"
      tabIndex={0}
      aria-label="Abrir planejamento do ciclo concluído"
      onClick={onNavigate}
      onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onNavigate(); }}
    >
      <div className="overflow-hidden rounded-lg border border-emerald-300/80 border-b-4 border-b-emerald-400 bg-[#171d25] text-white shadow-[0_4px_18px_rgba(0,0,0,0.35)]" role="status" aria-live="polite">
        <div className="flex items-center gap-3 border-b border-white/10 bg-gradient-to-r from-emerald-950 to-slate-800 px-3 py-1.5">
          <FaTrophy className="text-emerald-300" aria-hidden="true" />
          <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-emerald-300">Ciclo concluído</span>
          <button type="button" onClick={event => { event.stopPropagation(); onClose(); }} onKeyDown={event => event.stopPropagation()} className="ml-auto -my-1 -mr-1 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-2xl leading-none text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-white" aria-label="Fechar aviso de ciclo concluído">×</button>
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="pixel-icon flex h-14 w-14 shrink-0 items-center justify-center rounded-lg border-2 border-emerald-300 bg-emerald-950/70 text-2xl text-emerald-100">
            <FaTrophy aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-base font-bold text-white">{title}</p>
            <p className="mt-0.5 text-xs leading-4 text-slate-300">{body}</p>
            <span className="mt-1.5 inline-block rounded-full bg-emerald-300/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300">
              Meta alcançada
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
