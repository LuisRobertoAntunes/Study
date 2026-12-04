'use client';

import React from 'react';
import { FaCloud, FaCheckCircle, FaExclamationTriangle, FaSpinner, FaSyncAlt } from 'react-icons/fa';
import { useCloudSync } from '../context/CloudSyncContext';
import { useSupabaseAuth } from '../context/SupabaseAuthContext';

function describeConflictSide(value: unknown): string {
  if (value === null || value === undefined) return 'Sem esse dado';
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) {
    if (value.length === 0) return 'Nenhum item';
    const entries = value.map(describeConflictSide);
    return `${entries.slice(0, 4).join(', ')}${entries.length > 4 ? ` e mais ${entries.length - 4}` : ''}`;
  }
  if (typeof value !== 'object') return 'Dados preservados';

  const item = value as Record<string, unknown>;
  if (item.content && typeof item.content === 'object') return describeConflictSide(item.content);
  const parts: string[] = [];
  for (const key of ['subject', 'subjectName', 'name', 'title']) {
    if (typeof item[key] === 'string' && item[key]) { parts.push(item[key] as string); break; }
  }
  const subjectList = Array.isArray(item.subjects) ? item.subjects : null;
  if (subjectList) {
    const names = subjectList.map(subject => describeConflictSide(subject)).filter(Boolean);
    if (names.length) parts.push(`${names.length} matéria(s): ${names.slice(0, 4).join(', ')}`);
  }
  for (const key of ['hours', 'totalHours', 'studyHours', 'hoursPerWeek']) {
    const amount = item[key];
    if (typeof amount === 'number' && Number.isFinite(amount)) { parts.push(`${amount} h`); break; }
  }
  for (const key of ['minutes', 'totalMinutes']) {
    const amount = item[key];
    if (typeof amount === 'number' && Number.isFinite(amount)) { parts.push(`${Math.round(amount)} min`); break; }
  }
  for (const key of ['studyCycle', 'sessions', 'cycles']) {
    if (Array.isArray(item[key]) && item[key].length) {
      const sessions = item[key] as unknown[];
      const names = [...new Set(sessions.map(session => session && typeof session === 'object' ? (session as Record<string, unknown>).subject : null).filter((name): name is string => typeof name === 'string'))];
      const totalMinutes = Math.round(sessions.reduce<number>((sum, session) => {
        const duration = session && typeof session === 'object' ? (session as Record<string, unknown>).duration : null;
        return sum + (typeof duration === 'number' && Number.isFinite(duration) ? duration : 0);
      }, 0));
      const durationLabel = totalMinutes > 0
        ? `${Math.floor(totalMinutes / 60) ? `${Math.floor(totalMinutes / 60)} h ` : ''}${totalMinutes % 60 ? `${totalMinutes % 60} min` : ''}`.trim()
        : '';
      parts.push(`${sessions.length} sessão(ões)${durationLabel ? ` · ${durationLabel}` : ''}${names.length ? ` · ${names.join(', ')}` : ''}`);
      break;
    }
  }
  return parts.join(' — ') || 'Dados de estudo preservados';
}

function describeConflictLabel(value: unknown, index: number): string {
  if (!value || typeof value !== 'object') return `Diferença ${index + 1}`;
  const item = value as Record<string, unknown>;
  const collection = typeof item.collection === 'string' ? item.collection.split('/')[0] : '';
  const category = collection === 'plans' ? 'Plano' : collection === 'cycles' ? 'Ciclo' : collection === 'clientData' ? 'Configurações' : 'Dados de estudo';
  const keyLabels: Record<string, string> = {
    subjects: 'matérias', records: 'registros de estudo', reviewRecords: 'revisões', simuladoRecords: 'simulados',
    studyCycle: 'ciclo de estudos', selectedDataFile: 'plano selecionado',
  };
  const key = typeof item.key === 'string' ? keyLabels[item.key] : undefined;
  return `${category}${key ? ` · ${key}` : ''}`;
}

const CloudSyncPanel = () => {
  const sync = useCloudSync();
  const auth = useSupabaseAuth();
  const user = auth.user;
  const statusLabel: Record<string, string> = {
    synced: 'Sincronizado', pending: 'Pendente', offline: 'Sem conexão', conflict: 'Requer sua escolha', failed: 'Falha na sincronização', unavailable: 'Indisponível',
  };
  const statusStyle: Record<string, string> = {
    synced: 'text-green-700 dark:text-green-400', pending: 'text-amber-700 dark:text-amber-400', offline: 'text-gray-600 dark:text-slate-400', conflict: 'text-amber-700 dark:text-amber-400', failed: 'text-red-700 dark:text-red-400', unavailable: 'text-gray-600 dark:text-slate-400',
  };
  return <section className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-lg border border-gray-100 dark:border-slate-700" aria-label="Sincronização em nuvem">
    <div className="flex items-start justify-between gap-4 border-b pb-4 dark:border-slate-700">
      <div className="flex items-start gap-3">
        <FaCloud className="mt-1 text-xl text-gold-500" />
        <div><h2 className="text-xl font-bold text-gray-800 dark:text-slate-100">Sincronização em nuvem</h2>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">{user ? `Conta conectada: ${user.email || 'Google/Supabase'}` : 'Nenhuma conta Google/Supabase conectada'}</p>
        </div>
      </div>
      <span className={`flex items-center gap-2 text-sm font-semibold ${statusStyle[sync.status] || statusStyle.pending}`}>
        {sync.status === 'synced' ? <FaCheckCircle /> : sync.status === 'conflict' || sync.status === 'failed' ? <FaExclamationTriangle /> : sync.isSyncing ? <FaSpinner className="animate-spin" /> : <FaCloud />}
        {statusLabel[sync.status] || 'Pendente'}
      </span>
    </div>
    <div className="pt-4">
      <p className="text-sm text-gray-600 dark:text-slate-300">{sync.message}</p>
      {!auth.configured && <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">A sincronização não está configurada nesta instalação.</p>}
      {auth.configured && !user && <p className="mt-2 text-sm text-gray-500 dark:text-slate-400">Uma conta local legada não sincroniza. Entre com Google/Supabase para compartilhar dados entre dispositivos.</p>}
      {sync.lastSyncAt && <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">Última sincronização: {new Date(sync.lastSyncAt).toLocaleString('pt-BR')}</p>}
      <button type="button" onClick={() => void sync.syncNow()} disabled={sync.isSyncing || !auth.configured || !user || (typeof navigator !== 'undefined' && !navigator.onLine)} className="mt-4 inline-flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-gold-600 disabled:cursor-not-allowed disabled:opacity-50">
        {sync.isSyncing ? <FaSpinner className="animate-spin" /> : <FaSyncAlt />} Sincronizar agora
      </button>
    </div>
    {sync.conflicts.length > 0 && <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/50 dark:bg-amber-900/10">
      <h3 className="font-bold text-amber-900 dark:text-amber-300">Diferenças encontradas ({sync.conflicts.length})</h3>
      <p className="mt-1 text-sm text-amber-800 dark:text-amber-200">Compare as versões e escolha qual conjunto completo de dados deve prevalecer.</p>
      <ul className="mt-3 space-y-2 text-sm text-gray-700 dark:text-slate-300">
        {sync.conflicts.slice(0, 8).map((item, index) => <li key={index} className="rounded-md bg-white/70 p-3 dark:bg-slate-800/70"><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">{describeConflictLabel(item, index)}</p><div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2"><span><strong>Este PC</strong><br />{describeConflictSide((item as Record<string, unknown>)?.local)}</span><span className="pt-1 text-gray-400">↔</span><span><strong>Nuvem</strong><br />{describeConflictSide((item as Record<string, unknown>)?.remote)}</span></div></li>)}
      </ul>
      {sync.conflicts.length > 8 && <p className="mt-2 text-xs text-gray-600 dark:text-slate-400">e mais {sync.conflicts.length - 8} diferenças.</p>}
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <button type="button" disabled={sync.isSyncing} onClick={() => void sync.resolveConflicts('local')} className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50">Manter os dados deste PC</button>
        <button type="button" disabled={sync.isSyncing} onClick={() => void sync.resolveConflicts('remote')} className="rounded-lg bg-green-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-green-700 disabled:opacity-50">Manter os dados da nuvem</button>
      </div>
    </div>}
  </section>;
};

export default CloudSyncPanel;
