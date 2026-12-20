'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useData } from './DataContext';
import { useSupabaseAuth } from './SupabaseAuthContext';
import { assertStudyBackupPayload, type StudyBackupPayload } from '../lib/supabase/cloudBackup';
import { isResolvedStudyConflict } from '../lib/supabase/conflictResolution';
import { isBackupEmpty, publishSyncState, resolveStudyConflicts, saveSyncBase, synchronizeStudyData, type SyncState } from '../lib/supabase/syncEngine';
import { readSyncSnapshot, type StudySyncSnapshot } from '../lib/supabase/syncStore';

export type CloudSyncStatus = SyncState | 'unavailable';
interface CloudSyncValue {
  status: CloudSyncStatus;
  message: string;
  lastSyncAt: string | null;
  isSyncing: boolean;
  conflicts: unknown[];
  snapshot: StudySyncSnapshot | null;
  syncNow: () => Promise<void>;
  resolveConflicts: (choice: 'local' | 'remote') => Promise<void>;
}
const CloudSyncContext = createContext<CloudSyncValue | undefined>(undefined);

export function CloudSyncProvider({ children }: { children: React.ReactNode }) {
  const data = useData();
  const { exportAllData, importAllData, loading, selectedDataFile, availablePlans, studyPlans, studyRecords, reviewRecords, simuladoRecords, studyCycle, sessionProgressMap, completedCycles, cycleCountBaseline, cycleCreationSettings, currentProgressMinutes, studyHours, weeklyQuestionsGoal, studyDays, reminderNotes } = data;
  const { data: nextSession } = useSession();
  const auth = useSupabaseAuth();
  const sessionUser = nextSession?.user;
  const userId = auth.user?.id && sessionUser?.authSource === 'supabase' && sessionUser.id === auth.user.id ? auth.user.id : null;
  const [status, setStatus] = useState<CloudSyncStatus>('pending');
  const statusRef = useRef(status);
  statusRef.current = status;
  const [message, setMessage] = useState('Aguardando sincronização.');
  const [lastSyncAt, setLastSyncAt] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [conflicts, setConflicts] = useState<unknown[]>([]);
  const [snapshot, setSnapshot] = useState<StudySyncSnapshot | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const busy = useRef(false);
  const mounted = useRef(true);
  const conflictUserId = useRef<string | null>(null);
  const initialSyncUserId = useRef<string | null>(null);

  const publish = useCallback((next: CloudSyncStatus, text: string) => {
    setStatus(next); setMessage(text);
    if (next !== 'unavailable') publishSyncState(next, text);
  }, []);

  const doSync = useCallback(async (force = false) => {
    if (busy.current) return;
    if (!auth.configured) { publish('unavailable', 'Sincronização em nuvem não configurada neste build.'); return; }
    if (!userId) { publish('unavailable', auth.user ? 'Para sincronizar, entre no Study com a conta Google/Supabase conectada.' : 'Entre com sua conta Google/Supabase para sincronizar entre dispositivos.'); return; }
    if (loading || auth.loading) return;
    const isManualRestoreSync = typeof window !== 'undefined' && sessionStorage.getItem('study:manual-restore-pending') === '1';
    if (isManualRestoreSync) {
      if (!force) return;
      sessionStorage.removeItem('study:manual-restore-pending');
    }
    if (typeof navigator !== 'undefined' && !navigator.onLine) { publish('offline', 'Sem conexão. As alterações permanecem neste PC e serão sincronizadas quando a rede voltar.'); return; }
    busy.current = true; setIsSyncing(true); publish('pending', 'Sincronizando seus dados de estudo…');
    try {
      const local = await exportAllData();
      assertStudyBackupPayload(local);
      // Uma restauração manual começa uma nova linha de base local. Assim,
      // uma nuvem vazia recebe os dados locais; uma nuvem diferente gera
      // conflito em vez de substituir silenciosamente o computador.
      const manualRestoreBase = { plans: [], cycles: [], clientData: { version: 3 as const } };
      const result = await synchronizeStudyData(userId, local, isManualRestoreSync ? manualRestoreBase : undefined);
      if ((result.conflicts || []).length > 0) {
        setSnapshot(result.snapshot);
        setConflicts(result.conflicts);
        conflictUserId.current = userId;
        setLastSyncAt(new Date().toISOString());
        publish('conflict', 'Há diferenças entre este PC e a nuvem. Seus arquivos locais não foram substituídos.');
        return;
      }
      if (result.localNeedsUpdate && isBackupEmpty(result.payload) && !isBackupEmpty(local)) {
        const message = 'A nuvem retornou um backup vazio, mas este PC tem dados. Nada foi apagado; compare as versões e escolha qual manter.';
        setSnapshot(result.snapshot);
        setConflicts([{
          type: 'item_conflict',
          collection: 'plans',
          key: 'backup',
          message,
          local: `${local.plans.length} plano(s), ${local.cycles?.length ?? 0} ciclo(s)`,
          remote: `${result.payload.plans.length} plano(s), ${result.payload.cycles?.length ?? 0} ciclo(s)`,
        }]);
        conflictUserId.current = userId;
        setLastSyncAt(new Date().toISOString());
        publish('conflict', message);
        return;
      }
      if (result.localNeedsUpdate) {
        assertStudyBackupPayload(result.payload);
        await importAllData(result.payload);
        saveSyncBase(userId, result.payload);
        // importAllData agenda reload; não avance a base antes de concluir a aplicação.
        return;
      }
      saveSyncBase(userId, result.payload);
      setSnapshot(result.snapshot);
      setConflicts(result.conflicts || []);
      const hasConflicts = (result.conflicts || []).length > 0;
      setLastSyncAt(new Date().toISOString());
      publish(hasConflicts ? 'conflict' : 'synced', hasConflicts ? 'Há diferenças que precisam da sua escolha.' : 'Seus dados estão sincronizados.');
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Não foi possível sincronizar agora.';
      publish('failed', text);
    } finally {
      busy.current = false;
      if (mounted.current) setIsSyncing(false);
    }
  }, [auth.configured, auth.loading, auth.user, loading, exportAllData, importAllData, userId, publish]);

  const syncNow = useCallback(() => doSync(true), [doSync]);

  const resolve = useCallback(async (choice: 'local' | 'remote') => {
    if (!userId || !snapshot || busy.current) return;
    busy.current = true; setIsSyncing(true);
    try {
      const local = await exportAllData();
      assertStudyBackupPayload(local);
      const saved = await resolveStudyConflicts(userId, snapshot.revision, local, choice);
      setSnapshot(saved);
      conflictUserId.current = null;
      const chosen = choice === 'remote' ? saved.payload : local;
      if (choice === 'remote') {
        assertStudyBackupPayload(chosen);
        await importAllData(chosen);
        saveSyncBase(userId, chosen as StudyBackupPayload);
        return;
      }
      assertStudyBackupPayload(chosen);
      saveSyncBase(userId, chosen as StudyBackupPayload);
      setConflicts([]);
      setLastSyncAt(new Date().toISOString());
      publish('synced', 'Você manteve os dados deste PC; a nuvem foi atualizada.');
    } catch (error) {
      const text = error instanceof Error ? error.message : 'Não foi possível resolver as diferenças.';
      setMessage(text);
      // CAS stale: releia somente a comparação; jamais sobrescreva automaticamente.
      if (text.includes('mudaram enquanto') || text.includes('não está mais disponível')) {
        try { const latest = await readSyncSnapshot(userId); if (latest) { setSnapshot(latest); setConflicts(Array.isArray(latest.conflicts) ? latest.conflicts.filter(conflict => !isResolvedStudyConflict(conflict)) : []); } } catch { /* preserve local data and the stale warning */ }
        conflictUserId.current = userId;
        publish('conflict', text);
      } else publish('failed', text);
    } finally { busy.current = false; if (mounted.current) setIsSyncing(false); }
  }, [userId, snapshot, exportAllData, importAllData, publish]);

  useEffect(() => { mounted.current = true; return () => { mounted.current = false; if (timer.current) clearTimeout(timer.current); }; }, []);
  useEffect(() => {
    if (loading || auth.loading) return;
    if (!auth.configured || !userId) {
      initialSyncUserId.current = null;
      setConflicts([]); setSnapshot(null); conflictUserId.current = null;
      publish('unavailable', auth.configured ? 'Sincronização disponível após entrar com Google/Supabase.' : 'Sincronização em nuvem não configurada neste build.');
      return;
    }
    if (conflictUserId.current && conflictUserId.current !== userId) {
      setConflicts([]); setSnapshot(null); conflictUserId.current = null;
    }
    if (statusRef.current === 'conflict' && conflictUserId.current === userId) return;
    if (typeof navigator !== 'undefined' && !navigator.onLine) { publish('offline', 'Sem conexão.'); return; }
    if (initialSyncUserId.current !== userId) {
      initialSyncUserId.current = userId;

      // Depois de uma restauração manual, os arquivos locais recém-instalados
      // devem ser a fonte da verdade durante este primeiro carregamento.
      // Sem esta proteção, uma sincronização inicial concorrente pode observar
      // um estado vazio e sobrescrever a restauração antes de o DataContext terminar.
      if (typeof window !== 'undefined' && sessionStorage.getItem('study:manual-restore-pending') === '1') {
        publish('synced', 'Backup restaurado localmente; sincronização automática pausada após a restauração.');
        return;
      }

      void doSync();
      return;
    }
    const schedule = () => { if (timer.current) clearTimeout(timer.current); timer.current = setTimeout(() => { void doSync(); }, 1200); };
    schedule();
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [loading, selectedDataFile, availablePlans, studyPlans, studyRecords, reviewRecords, simuladoRecords, studyCycle, sessionProgressMap, completedCycles, cycleCountBaseline, cycleCreationSettings, currentProgressMinutes, studyHours, weeklyQuestionsGoal, studyDays, reminderNotes, auth.loading, auth.configured, userId, doSync, publish]);

  useEffect(() => {
    const online = () => {
      if (userId) initialSyncUserId.current = userId;
      publish('pending', 'Conexão restabelecida; preparando sincronização.');
      void doSync();
    };
    const offline = () => publish('offline', 'Sem conexão. As alterações permanecem neste PC.');
    window.addEventListener('online', online); window.addEventListener('offline', offline);
    return () => { window.removeEventListener('online', online); window.removeEventListener('offline', offline); };
  }, [doSync, publish, userId]);

  const value = useMemo(() => ({ status, message, lastSyncAt, isSyncing, conflicts, snapshot, syncNow, resolveConflicts: resolve }), [status, message, lastSyncAt, isSyncing, conflicts, snapshot, syncNow, resolve]);
  return <CloudSyncContext.Provider value={value}>{children}</CloudSyncContext.Provider>;
}

export function useCloudSync() {
  const value = useContext(CloudSyncContext);
  if (!value) throw new Error('useCloudSync deve ser usado dentro de CloudSyncProvider.');
  return value;
}
