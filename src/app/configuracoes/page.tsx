'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FaArrowLeft, FaBell, FaCog, FaPaintBrush, FaTimes, FaPlus, FaTrash } from 'react-icons/fa';
import ThemeToggleButton from '@/components/ThemeToggleButton';
import {
  defaultNotificationPreferences,
  defaultNotificationSchedule,
  getNotificationPreferences,
  getNotificationSchedule,
  notifyTestNative,
  requestNotificationPermission,
  saveNotificationPreferences,
  saveNotificationSchedule,
  type NotificationCategory,
  type NotificationPreferences,
  type NotificationSchedule,
} from '@/lib/notifications';

const notificationOptions = [
  { key: 'achievements', label: 'Notificação de conquista', description: 'Avise quando você alcançar um novo marco.' },
  { key: 'scheduledReviews', label: 'Revisão prevista', description: 'Lembre sobre as revisões programadas.' },
  { key: 'overdueReviews', label: 'Revisão atrasada', description: 'Lembre quando houver uma revisão pendente.' },
  { key: 'pomodoro', label: 'Pomodoro', description: 'Avise ao terminar uma sessão de foco.' },
] as const;

type NotificationKey = NotificationCategory;

export default function ConfiguracoesPage() {
  const [isSkinModalOpen, setIsSkinModalOpen] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState<NotificationPreferences>(defaultNotificationPreferences);
  const [notificationSchedule, setNotificationSchedule] = useState<NotificationSchedule>(defaultNotificationSchedule);
  const [newNotificationTime, setNewNotificationTime] = useState('09:00');
  const [testMessage, setTestMessage] = useState('');

  useEffect(() => {
    setNotificationPreferences(getNotificationPreferences());
    setNotificationSchedule(getNotificationSchedule());
  }, []);

  async function handleNotificationToggle(key: NotificationKey) {
    const nextValue = !notificationPreferences[key];
    if (nextValue && typeof window === 'undefined') return;
    if (nextValue && !('Notification' in window)) return;

    const permission = nextValue ? await requestNotificationPermission() : 'granted';
    if (nextValue && permission !== 'granted') return;

    const nextPreferences = { ...notificationPreferences, [key]: nextValue };
    setNotificationPreferences(nextPreferences);
    saveNotificationPreferences(nextPreferences);
  }

  function handleAddNotificationTime() {
    if (notificationSchedule.includes(newNotificationTime)) return;
    const nextSchedule = [...notificationSchedule, newNotificationTime].sort();
    setNotificationSchedule(nextSchedule);
    saveNotificationSchedule(nextSchedule);
  }

  function handleRemoveNotificationTime(time: string) {
    const nextSchedule = notificationSchedule.filter((item) => item !== time);
    setNotificationSchedule(nextSchedule);
    saveNotificationSchedule(nextSchedule);
  }

  async function handleTestNotification() {
    setTestMessage('');
    const permission = await requestNotificationPermission();
    if (permission !== 'granted') {
      setTestMessage('Permissão de notificação não concedida.');
      return;
    }

    setTestMessage(
      notifyTestNative()
        ? 'Notificação de teste enviada.'
        : 'Não foi possível enviar a notificação neste navegador.',
    );
  }

  return (
    <section className="relative z-10 mx-auto max-w-5xl px-4 py-4 pb-16 md:px-0">
      <Link href="/conta" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-gold-600 hover:text-gold-700 dark:text-gold-400 dark:hover:text-gold-300">
        <FaArrowLeft aria-hidden="true" />
        Voltar para minha conta
      </Link>

      <div className="flex items-center gap-4 rounded-xl border border-gray-100 bg-white p-5 text-gray-700 shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:p-6">
        <span className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-gold-400 bg-gold-50 text-2xl text-gold-500 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300">
          <FaCog aria-hidden="true" />
        </span>
        <div>
          <p className="mb-1 text-sm font-semibold uppercase tracking-wide text-gold-600 dark:text-gold-400">Preferências</p>
          <h1 className="text-2xl font-bold text-gray-700 dark:text-slate-100 md:text-3xl">Configurações</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">Personalize a experiência do Study Desktop.</p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="flex items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
          <div>
            <strong className="mb-2 block text-base font-bold text-gray-700 dark:text-slate-100">Tema da interface</strong>
            <span className="block text-sm leading-6 text-gray-600 dark:text-slate-300">Alterne entre o modo claro e escuro.</span>
          </div>
          <ThemeToggleButton />
        </div>

        <button type="button" onClick={() => setIsSkinModalOpen(true)} className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 text-left shadow-md transition hover:-translate-y-0.5 hover:border-gold-400 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800 dark:hover:border-gold-500">
          <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-gold-400 bg-gold-50 text-xl text-gold-600 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300">
            <FaPaintBrush aria-hidden="true" />
          </span>
          <span>
            <strong className="mb-1 block text-base font-bold text-gray-700 dark:text-slate-100">Alterar skin</strong>
            <span className="block text-sm leading-6 text-gray-600 dark:text-slate-300">Personalize a aparência do Study Desktop.</span>
          </span>
        </button>

        <div className="md:col-start-1 mt-4 rounded-xl border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-col gap-1">
          <strong className="text-base font-bold text-gray-700 dark:text-slate-100">Horários das notificações</strong>
          <span className="text-sm leading-6 text-gray-600 dark:text-slate-300">Defina um ou vários horários fixos para as revisões previstas e atrasadas. Conquistas e Pomodoro continuam sendo avisados somente quando acontecerem.</span>
        </div>
        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1 text-sm font-semibold text-gray-700 dark:text-slate-200">
            Novo horário
            <input type="time" value={newNotificationTime} onChange={(event) => setNewNotificationTime(event.target.value)} className="mt-1 block w-full rounded-lg border border-gray-300 bg-white px-3 py-2 font-normal text-gray-700 shadow-sm dark:border-slate-600 dark:bg-slate-700 dark:text-slate-100" />
          </label>
          <button type="button" onClick={handleAddNotificationTime} className="inline-flex items-center justify-center gap-2 rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gold-600">
            <FaPlus aria-hidden="true" /> Adicionar horário
          </button>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {notificationSchedule.map((time) => (
            <span key={time} className="inline-flex items-center gap-2 rounded-full bg-gold-50 px-3 py-1.5 text-sm font-semibold text-gold-700 dark:bg-slate-700 dark:text-gold-300">
              {time}
              <button type="button" onClick={() => handleRemoveNotificationTime(time)} aria-label={`Remover horário ${time}`} className="text-gold-600 hover:text-red-600 dark:text-gold-300 dark:hover:text-red-400"><FaTrash aria-hidden="true" /></button>
            </span>
          ))}
          {notificationSchedule.length === 0 && <span className="text-sm text-gray-500 dark:text-slate-400">Nenhum horário configurado.</span>}
        </div>
        <div className="mt-5 border-t border-gray-100 pt-4 dark:border-slate-700">
          <button type="button" onClick={() => void handleTestNotification()} className="rounded-lg border border-gold-500 px-4 py-2 text-sm font-semibold text-gold-700 transition hover:bg-gold-50 dark:text-gold-300 dark:hover:bg-slate-700">
            Testar notificação
          </button>
          {testMessage && <p className="mt-2 text-sm text-gray-600 dark:text-slate-300" role="status">{testMessage}</p>}
        </div>
      </div>

        <div className="md:col-start-1 rounded-xl border border-gray-200 bg-white p-5 shadow-md dark:border-slate-700 dark:bg-slate-800">
          <div className="mb-4 flex items-center gap-4">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-gold-400 bg-gold-50 text-xl text-gold-600 dark:border-gold-500 dark:bg-slate-700 dark:text-gold-300">
              <FaBell aria-hidden="true" />
            </span>
            <span>
              <strong className="mb-1 block text-base font-bold text-gray-700 dark:text-slate-100">Notificações</strong>
              <span className="block text-sm leading-6 text-gray-600 dark:text-slate-300">Escolha quais avisos deseja receber.</span>
            </span>
          </div>
          <div className="space-y-3">
            {notificationOptions.map(({ key, label, description }) => (
              <label key={key} className="flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-100 p-3 transition hover:border-gold-300 dark:border-slate-700 dark:hover:border-gold-600">
                <span>
                  <strong className="block text-sm font-semibold text-gray-700 dark:text-slate-100">{label}</strong>
                  <span className="block text-xs leading-5 text-gray-500 dark:text-slate-400">{description}</span>
                </span>
                <input type="checkbox" checked={notificationPreferences[key]} onChange={() => void handleNotificationToggle(key)} className="h-5 w-5 shrink-0 accent-gold-500" />
              </label>
            ))}
          </div>
        </div>
      </div>

      {isSkinModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" role="dialog" aria-modal="true" aria-labelledby="skin-modal-title">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl dark:bg-slate-800">
            <div className="mb-4 flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-gold-50 text-xl text-gold-600 dark:bg-slate-700 dark:text-gold-300"><FaPaintBrush aria-hidden="true" /></span>
                <h2 id="skin-modal-title" className="text-xl font-bold text-gray-700 dark:text-slate-100">Em manutenção</h2>
              </div>
              <button type="button" onClick={() => setIsSkinModalOpen(false)} aria-label="Fechar" className="rounded-full p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-slate-700 dark:hover:text-slate-200"><FaTimes /></button>
            </div>
            <p className="text-sm leading-6 text-gray-600 dark:text-slate-300">Essa funcionalidade vai ser disponibilizada em breve.</p>
            <div className="mt-6 flex justify-end"><button type="button" onClick={() => setIsSkinModalOpen(false)} className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-gold-600">Entendi</button></div>
          </div>
        </div>
      )}
    </section>
  );
}
