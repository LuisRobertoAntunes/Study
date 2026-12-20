import type { ReviewRecord, StudyRecord } from '../context/DataContext';
import { getPagesRead } from './studyMetrics';

export type AchievementCategory = 'facil' | 'media' | 'dificil' | 'lendaria';
export type AchievementIcon =
  | 'seedling'
  | 'book'
  | 'clock'
  | 'calendar'
  | 'fire'
  | 'repeat'
  | 'medal'
  | 'crown'
  | 'star'
  | 'bolt'
  | 'shield'
  | 'brain'
  | 'coffee'
  | 'graduation'
  | 'pencil'
  | 'check'
  | 'rocket'
  | 'gem'
  | 'infinity'
  | 'mountain'
  | 'flag'
  | 'hourglass'
  | 'laptop'
  | 'gamepad'
  | 'key'
  | 'dumbbell'
  | 'lightbulb'
  | 'certificate'
  | 'folder'
  | 'chart'
  | 'target'
  | 'wand'
  | 'pages'
  | 'questions';

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  icon: AchievementIcon;
  category: AchievementCategory;
  target: number;
  metric: AchievementMetric;
}

export interface AchievementProgress {
  definition: AchievementDefinition;
  progress: number;
  unlocked: boolean;
  calculatedUnlockDate?: string;
  unlockedAt?: string;
  retroactive?: boolean;
  notificationSent?: boolean;
}

export interface StoredAchievementUnlock {
  achievementId: string;
  unlockedAt: string;
  progressAtUnlock: number;
  retroactive: boolean;
  notificationSent: boolean;
}

export type AchievementMetric =
  | 'studySessions'
  | 'studyMinutes'
  | 'studyDays'
  | 'studySubjects'
  | 'reviewCount'
  | 'reviewDays'
  | 'streak'
  | 'pagesRead'
  | 'questionsAnswered';

export const ACHIEVEMENTS_STORAGE_KEY = 'studyAchievementsState';
export const ACHIEVEMENTS_INITIALIZED_KEY = 'studyAchievementsInitialized';

const coreAchievementDefinitions: AchievementDefinition[] = [
  { id: 'first-study', name: 'Primeiro Passo', description: 'Registre seu primeiro estudo no Study.', icon: 'seedling', category: 'facil', target: 1, metric: 'studySessions' },
  { id: 'first-review', name: 'Primeira Revisão', description: 'Conclua sua primeira revisão programada.', icon: 'book', category: 'facil', target: 1, metric: 'reviewCount' },
  { id: 'first-hour', name: 'Primeira Hora', description: 'Acumule uma hora de estudo.', icon: 'clock', category: 'facil', target: 60, metric: 'studyMinutes' },
  { id: 'three-study-days', name: 'Começando o Ritmo', description: 'Estude em três dias diferentes.', icon: 'calendar', category: 'facil', target: 3, metric: 'studyDays' },
  { id: 'five-sessions', name: 'Foco Constante', description: 'Complete cinco sessões de estudo.', icon: 'bolt', category: 'facil', target: 5, metric: 'studySessions' },
  { id: 'three-day-streak', name: 'Pequena Sequência', description: 'Estude por três dias consecutivos.', icon: 'fire', category: 'facil', target: 3, metric: 'streak' },
  { id: 'ten-hours', name: 'Dez Horas de Estudo', description: 'Acumule dez horas de estudo.', icon: 'clock', category: 'media', target: 600, metric: 'studyMinutes' },
  { id: 'ten-sessions', name: 'Disciplina em Construção', description: 'Complete dez sessões de estudo.', icon: 'repeat', category: 'media', target: 10, metric: 'studySessions' },
  { id: 'ten-reviews', name: 'Revisor Frequente', description: 'Conclua dez revisões.', icon: 'book', category: 'media', target: 10, metric: 'reviewCount' },
  { id: 'seven-day-streak', name: 'Semana Produtiva', description: 'Estude por sete dias consecutivos.', icon: 'fire', category: 'media', target: 7, metric: 'streak' },
  { id: 'five-subjects', name: 'Explorador de Matérias', description: 'Estude cinco matérias diferentes.', icon: 'brain', category: 'media', target: 5, metric: 'studySubjects' },
  { id: 'twenty-study-days', name: 'Mês em Construção', description: 'Estude em vinte dias diferentes.', icon: 'calendar', category: 'media', target: 20, metric: 'studyDays' },
  { id: 'fifty-hours', name: 'Maratona do Conhecimento', description: 'Acumule cinquenta horas de estudo.', icon: 'medal', category: 'dificil', target: 3000, metric: 'studyMinutes' },
  { id: 'fifty-sessions', name: 'Foco Inabalável', description: 'Complete cinquenta sessões de estudo.', icon: 'bolt', category: 'dificil', target: 50, metric: 'studySessions' },
  { id: 'one-hundred-reviews', name: 'Mestre das Revisões', description: 'Conclua cem revisões.', icon: 'book', category: 'dificil', target: 100, metric: 'reviewCount' },
  { id: 'thirty-day-streak', name: 'Disciplina de Ferro', description: 'Estude por trinta dias consecutivos.', icon: 'shield', category: 'dificil', target: 30, metric: 'streak' },
  { id: 'ten-subjects', name: 'Polímata', description: 'Estude dez matérias diferentes.', icon: 'brain', category: 'dificil', target: 10, metric: 'studySubjects' },
  { id: 'one-hundred-study-days', name: 'Constância Imparável', description: 'Estude em cem dias diferentes.', icon: 'calendar', category: 'dificil', target: 100, metric: 'studyDays' },
  { id: 'five-hundred-hours', name: 'Lenda do Study', description: 'Acumule quinhentas horas de estudo.', icon: 'crown', category: 'lendaria', target: 30000, metric: 'studyMinutes' },
  { id: 'one-thousand-sessions', name: 'Mente Incansável', description: 'Complete mil sessões de estudo.', icon: 'star', category: 'lendaria', target: 1000, metric: 'studySessions' },
  { id: 'one-thousand-reviews', name: 'Mestre Supremo das Revisões', description: 'Conclua mil revisões.', icon: 'crown', category: 'lendaria', target: 1000, metric: 'reviewCount' },
  { id: 'one-year-streak', name: 'O Ano Inteiro', description: 'Estude por 365 dias consecutivos.', icon: 'crown', category: 'lendaria', target: 365, metric: 'streak' },
  { id: 'pages-read-10', name: '10 páginas lidas', description: 'Leia 10 páginas registradas nos seus estudos.', icon: 'pages', category: 'facil', target: 10, metric: 'pagesRead' },
  { id: 'pages-read-25', name: '25 páginas lidas', description: 'Leia 25 páginas registradas nos seus estudos.', icon: 'pages', category: 'facil', target: 25, metric: 'pagesRead' },
  { id: 'pages-read-50', name: '50 páginas lidas', description: 'Leia 50 páginas registradas nos seus estudos.', icon: 'pages', category: 'facil', target: 50, metric: 'pagesRead' },
  { id: 'pages-read-75', name: '75 páginas lidas', description: 'Leia 75 páginas registradas nos seus estudos.', icon: 'pages', category: 'facil', target: 75, metric: 'pagesRead' },
  { id: 'pages-read-100', name: '100 páginas lidas', description: 'Leia 100 páginas registradas nos seus estudos.', icon: 'pages', category: 'media', target: 100, metric: 'pagesRead' },
  { id: 'pages-read-150', name: '150 páginas lidas', description: 'Leia 150 páginas registradas nos seus estudos.', icon: 'pages', category: 'media', target: 150, metric: 'pagesRead' },
  { id: 'pages-read-200', name: '200 páginas lidas', description: 'Leia 200 páginas registradas nos seus estudos.', icon: 'pages', category: 'media', target: 200, metric: 'pagesRead' },
  { id: 'pages-read-300', name: '300 páginas lidas', description: 'Leia 300 páginas registradas nos seus estudos.', icon: 'pages', category: 'media', target: 300, metric: 'pagesRead' },
  { id: 'pages-read-450', name: '450 páginas lidas', description: 'Leia 450 páginas registradas nos seus estudos.', icon: 'pages', category: 'media', target: 450, metric: 'pagesRead' },
  { id: 'pages-read-500', name: '500 páginas lidas', description: 'Leia 500 páginas registradas nos seus estudos.', icon: 'pages', category: 'dificil', target: 500, metric: 'pagesRead' },
  { id: 'pages-read-750', name: '750 páginas lidas', description: 'Leia 750 páginas registradas nos seus estudos.', icon: 'pages', category: 'dificil', target: 750, metric: 'pagesRead' },
  { id: 'pages-read-1000', name: '1.000 páginas lidas', description: 'Leia 1.000 páginas registradas nos seus estudos.', icon: 'pages', category: 'dificil', target: 1000, metric: 'pagesRead' },
  { id: 'pages-read-1500', name: '1.500 páginas lidas', description: 'Leia 1.500 páginas registradas nos seus estudos.', icon: 'pages', category: 'dificil', target: 1500, metric: 'pagesRead' },
  { id: 'pages-read-2000', name: '2.000 páginas lidas', description: 'Leia 2.000 páginas registradas nos seus estudos.', icon: 'pages', category: 'lendaria', target: 2000, metric: 'pagesRead' },
  { id: 'pages-read-3000', name: '3.000 páginas lidas', description: 'Leia 3.000 páginas registradas nos seus estudos.', icon: 'pages', category: 'lendaria', target: 3000, metric: 'pagesRead' },
  { id: 'pages-read-5000', name: '5.000 páginas lidas', description: 'Leia 5.000 páginas registradas nos seus estudos.', icon: 'pages', category: 'lendaria', target: 5000, metric: 'pagesRead' },
  { id: 'pages-read-7500', name: '7.500 páginas lidas', description: 'Leia 7.500 páginas registradas nos seus estudos.', icon: 'pages', category: 'lendaria', target: 7500, metric: 'pagesRead' },
  { id: 'pages-read-10000', name: '10.000 páginas lidas', description: 'Leia 10.000 páginas registradas nos seus estudos.', icon: 'pages', category: 'lendaria', target: 10000, metric: 'pagesRead' },
  { id: 'questions-answered-25', name: '25 questões resolvidas', description: 'Resolva 25 questões nos seus estudos.', icon: 'questions', category: 'facil', target: 25, metric: 'questionsAnswered' },
  { id: 'questions-answered-50', name: '50 questões resolvidas', description: 'Resolva 50 questões nos seus estudos.', icon: 'questions', category: 'facil', target: 50, metric: 'questionsAnswered' },
  { id: 'questions-answered-100', name: '100 questões resolvidas', description: 'Resolva 100 questões nos seus estudos.', icon: 'questions', category: 'facil', target: 100, metric: 'questionsAnswered' },
  { id: 'questions-answered-150', name: '150 questões resolvidas', description: 'Resolva 150 questões nos seus estudos.', icon: 'questions', category: 'media', target: 150, metric: 'questionsAnswered' },
  { id: 'questions-answered-200', name: '200 questões resolvidas', description: 'Resolva 200 questões nos seus estudos.', icon: 'questions', category: 'media', target: 200, metric: 'questionsAnswered' },
  { id: 'questions-answered-250', name: '250 questões resolvidas', description: 'Resolva 250 questões nos seus estudos.', icon: 'questions', category: 'media', target: 250, metric: 'questionsAnswered' },
  { id: 'questions-answered-300', name: '300 questões resolvidas', description: 'Resolva 300 questões nos seus estudos.', icon: 'questions', category: 'media', target: 300, metric: 'questionsAnswered' },
  { id: 'questions-answered-450', name: '450 questões resolvidas', description: 'Resolva 450 questões nos seus estudos.', icon: 'questions', category: 'dificil', target: 450, metric: 'questionsAnswered' },
  { id: 'questions-answered-500', name: '500 questões resolvidas', description: 'Resolva 500 questões nos seus estudos.', icon: 'questions', category: 'dificil', target: 500, metric: 'questionsAnswered' },
  { id: 'questions-answered-750', name: '750 questões resolvidas', description: 'Resolva 750 questões nos seus estudos.', icon: 'questions', category: 'dificil', target: 750, metric: 'questionsAnswered' },
  { id: 'questions-answered-1000', name: '1.000 questões resolvidas', description: 'Resolva 1.000 questões nos seus estudos.', icon: 'questions', category: 'dificil', target: 1000, metric: 'questionsAnswered' },
  { id: 'questions-answered-1500', name: '1.500 questões resolvidas', description: 'Resolva 1.500 questões nos seus estudos.', icon: 'questions', category: 'dificil', target: 1500, metric: 'questionsAnswered' },
  { id: 'questions-answered-2000', name: '2.000 questões resolvidas', description: 'Resolva 2.000 questões nos seus estudos.', icon: 'questions', category: 'lendaria', target: 2000, metric: 'questionsAnswered' },
  { id: 'questions-answered-3000', name: '3.000 questões resolvidas', description: 'Resolva 3.000 questões nos seus estudos.', icon: 'questions', category: 'lendaria', target: 3000, metric: 'questionsAnswered' },
  { id: 'questions-answered-5000', name: '5.000 questões resolvidas', description: 'Resolva 5.000 questões nos seus estudos.', icon: 'questions', category: 'lendaria', target: 5000, metric: 'questionsAnswered' },
  { id: 'questions-answered-10000', name: '10.000 questões resolvidas', description: 'Resolva 10.000 questões nos seus estudos.', icon: 'questions', category: 'lendaria', target: 10000, metric: 'questionsAnswered' },
];

const generatedAchievementDefinitions: AchievementDefinition[] = [
  { id: 'generated-001', name: 'Capítulo 2: Sessões', description: 'Complete 2 sessões de estudo.', icon: 'seedling', category: 'facil', target: 2, metric: 'studySessions' },
  { id: 'generated-002', name: 'Capítulo 3: Sessões', description: 'Complete 3 sessões de estudo.', icon: 'book', category: 'facil', target: 3, metric: 'studySessions' },
  { id: 'generated-003', name: 'Capítulo 8: Sessões', description: 'Complete 8 sessões de estudo.', icon: 'clock', category: 'facil', target: 8, metric: 'studySessions' },
  { id: 'generated-004', name: 'Capítulo 12: Sessões', description: 'Complete 12 sessões de estudo.', icon: 'calendar', category: 'facil', target: 12, metric: 'studySessions' },
  { id: 'generated-005', name: 'Capítulo 15: Sessões', description: 'Complete 15 sessões de estudo.', icon: 'fire', category: 'facil', target: 15, metric: 'studySessions' },
  { id: 'generated-006', name: 'Capítulo 20: Sessões', description: 'Complete 20 sessões de estudo.', icon: 'repeat', category: 'facil', target: 20, metric: 'studySessions' },
  { id: 'generated-007', name: 'Capítulo 25: Sessões', description: 'Complete 25 sessões de estudo.', icon: 'medal', category: 'facil', target: 25, metric: 'studySessions' },
  { id: 'generated-008', name: 'Cronista das 15 Minutos', description: 'Acumule 15 minutos de estudo registrados.', icon: 'star', category: 'facil', target: 15, metric: 'studyMinutes' },
  { id: 'generated-009', name: 'Cronista das 30 Minutos', description: 'Acumule 30 minutos de estudo registrados.', icon: 'bolt', category: 'facil', target: 30, metric: 'studyMinutes' },
  { id: 'generated-010', name: 'Cronista das 2 Horas', description: 'Acumule 2 horas de estudo registrados.', icon: 'shield', category: 'facil', target: 120, metric: 'studyMinutes' },
  { id: 'generated-011', name: 'Cronista das 3 Horas', description: 'Acumule 3 horas de estudo registrados.', icon: 'brain', category: 'facil', target: 180, metric: 'studyMinutes' },
  { id: 'generated-012', name: 'Cronista das 4 Horas', description: 'Acumule 4 horas de estudo registrados.', icon: 'crown', category: 'facil', target: 240, metric: 'studyMinutes' },
  { id: 'generated-013', name: 'Cronista das 5 Horas', description: 'Acumule 5 horas de estudo registrados.', icon: 'coffee', category: 'facil', target: 300, metric: 'studyMinutes' },
  { id: 'generated-014', name: 'Calendário de 2 Dias', description: 'Estude em 2 dias diferentes.', icon: 'graduation', category: 'facil', target: 2, metric: 'studyDays' },
  { id: 'generated-015', name: 'Calendário de 5 Dias', description: 'Estude em 5 dias diferentes.', icon: 'pencil', category: 'facil', target: 5, metric: 'studyDays' },
  { id: 'generated-016', name: 'Calendário de 7 Dias', description: 'Estude em 7 dias diferentes.', icon: 'check', category: 'facil', target: 7, metric: 'studyDays' },
  { id: 'generated-017', name: 'Calendário de 10 Dias', description: 'Estude em 10 dias diferentes.', icon: 'rocket', category: 'facil', target: 10, metric: 'studyDays' },
  { id: 'generated-018', name: 'Calendário de 15 Dias', description: 'Estude em 15 dias diferentes.', icon: 'gem', category: 'facil', target: 15, metric: 'studyDays' },
  { id: 'generated-019', name: 'Arquivo de 3 Revisões', description: 'Conclua 3 revisões programadas.', icon: 'infinity', category: 'facil', target: 3, metric: 'reviewCount' },
  { id: 'generated-020', name: 'Arquivo de 5 Revisões', description: 'Conclua 5 revisões programadas.', icon: 'mountain', category: 'facil', target: 5, metric: 'reviewCount' },
  { id: 'generated-021', name: 'Arquivo de 7 Revisões', description: 'Conclua 7 revisões programadas.', icon: 'flag', category: 'facil', target: 7, metric: 'reviewCount' },
  { id: 'generated-022', name: 'Arquivo de 15 Revisões', description: 'Conclua 15 revisões programadas.', icon: 'hourglass', category: 'facil', target: 15, metric: 'reviewCount' },
  { id: 'generated-023', name: 'Mapa de 2 Matérias', description: 'Estude 2 matérias diferentes.', icon: 'laptop', category: 'facil', target: 2, metric: 'studySubjects' },
  { id: 'generated-024', name: 'Mapa de 3 Matérias', description: 'Estude 3 matérias diferentes.', icon: 'gamepad', category: 'facil', target: 3, metric: 'studySubjects' },
  { id: 'generated-025', name: 'Mapa de 4 Matérias', description: 'Estude 4 matérias diferentes.', icon: 'key', category: 'facil', target: 4, metric: 'studySubjects' },
  { id: 'generated-026', name: 'Combo de 2 Dias', description: 'Mantenha uma sequência de 2 dias consecutivos.', icon: 'dumbbell', category: 'facil', target: 2, metric: 'streak' },
  { id: 'generated-027', name: 'Combo de 4 Dias', description: 'Mantenha uma sequência de 4 dias consecutivos.', icon: 'lightbulb', category: 'facil', target: 4, metric: 'streak' },
  { id: 'generated-028', name: 'Combo de 5 Dias', description: 'Mantenha uma sequência de 5 dias consecutivos.', icon: 'certificate', category: 'facil', target: 5, metric: 'streak' },
  { id: 'generated-029', name: 'Capítulo 15: Sessões', description: 'Complete 15 sessões de estudo.', icon: 'folder', category: 'media', target: 15, metric: 'studySessions' },
  { id: 'generated-030', name: 'Capítulo 20: Sessões', description: 'Complete 20 sessões de estudo.', icon: 'chart', category: 'media', target: 20, metric: 'studySessions' },
  { id: 'generated-031', name: 'Capítulo 25: Sessões', description: 'Complete 25 sessões de estudo.', icon: 'target', category: 'media', target: 25, metric: 'studySessions' },
  { id: 'generated-032', name: 'Capítulo 30: Sessões', description: 'Complete 30 sessões de estudo.', icon: 'wand', category: 'media', target: 30, metric: 'studySessions' },
  { id: 'generated-033', name: 'Capítulo 40: Sessões', description: 'Complete 40 sessões de estudo.', icon: 'seedling', category: 'media', target: 40, metric: 'studySessions' },
  { id: 'generated-034', name: 'Capítulo 60: Sessões', description: 'Complete 60 sessões de estudo.', icon: 'book', category: 'media', target: 60, metric: 'studySessions' },
  { id: 'generated-035', name: 'Cronista das 12 Horas', description: 'Acumule 12 horas de estudo registrados.', icon: 'clock', category: 'media', target: 720, metric: 'studyMinutes' },
  { id: 'generated-036', name: 'Cronista das 15 Horas', description: 'Acumule 15 horas de estudo registrados.', icon: 'calendar', category: 'media', target: 900, metric: 'studyMinutes' },
  { id: 'generated-037', name: 'Cronista das 20 Horas', description: 'Acumule 20 horas de estudo registrados.', icon: 'fire', category: 'media', target: 1200, metric: 'studyMinutes' },
  { id: 'generated-038', name: 'Cronista das 25 Horas', description: 'Acumule 25 horas de estudo registrados.', icon: 'repeat', category: 'media', target: 1500, metric: 'studyMinutes' },
  { id: 'generated-039', name: 'Cronista das 30 Horas', description: 'Acumule 30 horas de estudo registrados.', icon: 'medal', category: 'media', target: 1800, metric: 'studyMinutes' },
  { id: 'generated-040', name: 'Calendário de 30 Dias', description: 'Estude em 30 dias diferentes.', icon: 'star', category: 'media', target: 30, metric: 'studyDays' },
  { id: 'generated-041', name: 'Calendário de 40 Dias', description: 'Estude em 40 dias diferentes.', icon: 'bolt', category: 'media', target: 40, metric: 'studyDays' },
  { id: 'generated-042', name: 'Calendário de 50 Dias', description: 'Estude em 50 dias diferentes.', icon: 'shield', category: 'media', target: 50, metric: 'studyDays' },
  { id: 'generated-043', name: 'Calendário de 60 Dias', description: 'Estude em 60 dias diferentes.', icon: 'brain', category: 'media', target: 60, metric: 'studyDays' },
  { id: 'generated-044', name: 'Calendário de 75 Dias', description: 'Estude em 75 dias diferentes.', icon: 'crown', category: 'media', target: 75, metric: 'studyDays' },
  { id: 'generated-045', name: 'Arquivo de 20 Revisões', description: 'Conclua 20 revisões programadas.', icon: 'coffee', category: 'media', target: 20, metric: 'reviewCount' },
  { id: 'generated-046', name: 'Arquivo de 30 Revisões', description: 'Conclua 30 revisões programadas.', icon: 'graduation', category: 'media', target: 30, metric: 'reviewCount' },
  { id: 'generated-047', name: 'Arquivo de 40 Revisões', description: 'Conclua 40 revisões programadas.', icon: 'pencil', category: 'media', target: 40, metric: 'reviewCount' },
  { id: 'generated-048', name: 'Arquivo de 50 Revisões', description: 'Conclua 50 revisões programadas.', icon: 'check', category: 'media', target: 50, metric: 'reviewCount' },
  { id: 'generated-049', name: 'Mapa de 6 Matérias', description: 'Estude 6 matérias diferentes.', icon: 'rocket', category: 'media', target: 6, metric: 'studySubjects' },
  { id: 'generated-050', name: 'Mapa de 7 Matérias', description: 'Estude 7 matérias diferentes.', icon: 'gem', category: 'media', target: 7, metric: 'studySubjects' },
  { id: 'generated-051', name: 'Mapa de 8 Matérias', description: 'Estude 8 matérias diferentes.', icon: 'infinity', category: 'media', target: 8, metric: 'studySubjects' },
  { id: 'generated-052', name: 'Mapa de 9 Matérias', description: 'Estude 9 matérias diferentes.', icon: 'mountain', category: 'media', target: 9, metric: 'studySubjects' },
  { id: 'generated-053', name: 'Combo de 10 Dias', description: 'Mantenha uma sequência de 10 dias consecutivos.', icon: 'flag', category: 'media', target: 10, metric: 'streak' },
  { id: 'generated-054', name: 'Combo de 14 Dias', description: 'Mantenha uma sequência de 14 dias consecutivos.', icon: 'hourglass', category: 'media', target: 14, metric: 'streak' },
  { id: 'generated-055', name: 'Combo de 21 Dias', description: 'Mantenha uma sequência de 21 dias consecutivos.', icon: 'laptop', category: 'media', target: 21, metric: 'streak' },
  { id: 'generated-056', name: 'Capítulo 75: Sessões', description: 'Complete 75 sessões de estudo.', icon: 'gamepad', category: 'dificil', target: 75, metric: 'studySessions' },
  { id: 'generated-057', name: 'Capítulo 100: Sessões', description: 'Complete 100 sessões de estudo.', icon: 'key', category: 'dificil', target: 100, metric: 'studySessions' },
  { id: 'generated-058', name: 'Capítulo 150: Sessões', description: 'Complete 150 sessões de estudo.', icon: 'dumbbell', category: 'dificil', target: 150, metric: 'studySessions' },
  { id: 'generated-059', name: 'Capítulo 200: Sessões', description: 'Complete 200 sessões de estudo.', icon: 'lightbulb', category: 'dificil', target: 200, metric: 'studySessions' },
  { id: 'generated-060', name: 'Capítulo 250: Sessões', description: 'Complete 250 sessões de estudo.', icon: 'certificate', category: 'dificil', target: 250, metric: 'studySessions' },
  { id: 'generated-061', name: 'Cronista das 60 Horas', description: 'Acumule 60 horas de estudo registrados.', icon: 'folder', category: 'dificil', target: 3600, metric: 'studyMinutes' },
  { id: 'generated-062', name: 'Cronista das 5000 Minutos', description: 'Acumule 5000 minutos de estudo registrados.', icon: 'chart', category: 'dificil', target: 5000, metric: 'studyMinutes' },
  { id: 'generated-063', name: 'Cronista das 100 Horas', description: 'Acumule 100 horas de estudo registrados.', icon: 'target', category: 'dificil', target: 6000, metric: 'studyMinutes' },
  { id: 'generated-064', name: 'Cronista das 125 Horas', description: 'Acumule 125 horas de estudo registrados.', icon: 'wand', category: 'dificil', target: 7500, metric: 'studyMinutes' },
  { id: 'generated-065', name: 'Cronista das 10000 Minutos', description: 'Acumule 10000 minutos de estudo registrados.', icon: 'seedling', category: 'dificil', target: 10000, metric: 'studyMinutes' },
  { id: 'generated-066', name: 'Calendário de 120 Dias', description: 'Estude em 120 dias diferentes.', icon: 'book', category: 'dificil', target: 120, metric: 'studyDays' },
  { id: 'generated-067', name: 'Calendário de 150 Dias', description: 'Estude em 150 dias diferentes.', icon: 'clock', category: 'dificil', target: 150, metric: 'studyDays' },
  { id: 'generated-068', name: 'Calendário de 180 Dias', description: 'Estude em 180 dias diferentes.', icon: 'calendar', category: 'dificil', target: 180, metric: 'studyDays' },
  { id: 'generated-069', name: 'Calendário de 240 Dias', description: 'Estude em 240 dias diferentes.', icon: 'fire', category: 'dificil', target: 240, metric: 'studyDays' },
  { id: 'generated-070', name: 'Calendário de 300 Dias', description: 'Estude em 300 dias diferentes.', icon: 'repeat', category: 'dificil', target: 300, metric: 'studyDays' },
  { id: 'generated-071', name: 'Arquivo de 150 Revisões', description: 'Conclua 150 revisões programadas.', icon: 'medal', category: 'dificil', target: 150, metric: 'reviewCount' },
  { id: 'generated-072', name: 'Arquivo de 200 Revisões', description: 'Conclua 200 revisões programadas.', icon: 'star', category: 'dificil', target: 200, metric: 'reviewCount' },
  { id: 'generated-073', name: 'Arquivo de 300 Revisões', description: 'Conclua 300 revisões programadas.', icon: 'bolt', category: 'dificil', target: 300, metric: 'reviewCount' },
  { id: 'generated-074', name: 'Arquivo de 500 Revisões', description: 'Conclua 500 revisões programadas.', icon: 'shield', category: 'dificil', target: 500, metric: 'reviewCount' },
  { id: 'generated-075', name: 'Mapa de 12 Matérias', description: 'Estude 12 matérias diferentes.', icon: 'brain', category: 'dificil', target: 12, metric: 'studySubjects' },
  { id: 'generated-076', name: 'Mapa de 15 Matérias', description: 'Estude 15 matérias diferentes.', icon: 'crown', category: 'dificil', target: 15, metric: 'studySubjects' },
  { id: 'generated-077', name: 'Mapa de 20 Matérias', description: 'Estude 20 matérias diferentes.', icon: 'coffee', category: 'dificil', target: 20, metric: 'studySubjects' },
  { id: 'generated-078', name: 'Combo de 45 Dias', description: 'Mantenha uma sequência de 45 dias consecutivos.', icon: 'graduation', category: 'dificil', target: 45, metric: 'streak' },
  { id: 'generated-079', name: 'Combo de 60 Dias', description: 'Mantenha uma sequência de 60 dias consecutivos.', icon: 'pencil', category: 'dificil', target: 60, metric: 'streak' },
  { id: 'generated-080', name: 'Combo de 90 Dias', description: 'Mantenha uma sequência de 90 dias consecutivos.', icon: 'check', category: 'dificil', target: 90, metric: 'streak' },
  { id: 'generated-081', name: 'Combo de 120 Dias', description: 'Mantenha uma sequência de 120 dias consecutivos.', icon: 'rocket', category: 'dificil', target: 120, metric: 'streak' },
  { id: 'generated-082', name: 'Capítulo 1500: Sessões', description: 'Complete 1500 sessões de estudo.', icon: 'gem', category: 'lendaria', target: 1500, metric: 'studySessions' },
  { id: 'generated-083', name: 'Capítulo 2000: Sessões', description: 'Complete 2000 sessões de estudo.', icon: 'infinity', category: 'lendaria', target: 2000, metric: 'studySessions' },
  { id: 'generated-084', name: 'Capítulo 3000: Sessões', description: 'Complete 3000 sessões de estudo.', icon: 'mountain', category: 'lendaria', target: 3000, metric: 'studySessions' },
  { id: 'generated-085', name: 'Capítulo 5000: Sessões', description: 'Complete 5000 sessões de estudo.', icon: 'flag', category: 'lendaria', target: 5000, metric: 'studySessions' },
  { id: 'generated-086', name: 'Capítulo 10000: Sessões', description: 'Complete 10000 sessões de estudo.', icon: 'hourglass', category: 'lendaria', target: 10000, metric: 'studySessions' },
  { id: 'generated-087', name: 'Cronista das 40000 Minutos', description: 'Acumule 40000 minutos de estudo registrados.', icon: 'laptop', category: 'lendaria', target: 40000, metric: 'studyMinutes' },
  { id: 'generated-088', name: 'Cronista das 50000 Minutos', description: 'Acumule 50000 minutos de estudo registrados.', icon: 'gamepad', category: 'lendaria', target: 50000, metric: 'studyMinutes' },
  { id: 'generated-089', name: 'Cronista das 1250 Horas', description: 'Acumule 1250 horas de estudo registrados.', icon: 'key', category: 'lendaria', target: 75000, metric: 'studyMinutes' },
  { id: 'generated-090', name: 'Cronista das 100000 Minutos', description: 'Acumule 100000 minutos de estudo registrados.', icon: 'dumbbell', category: 'lendaria', target: 100000, metric: 'studyMinutes' },
  { id: 'generated-091', name: 'Cronista das 2500 Horas', description: 'Acumule 2500 horas de estudo registrados.', icon: 'lightbulb', category: 'lendaria', target: 150000, metric: 'studyMinutes' },
  { id: 'generated-092', name: 'Calendário de 365 Dias', description: 'Estude em 365 dias diferentes.', icon: 'certificate', category: 'lendaria', target: 365, metric: 'studyDays' },
  { id: 'generated-093', name: 'Calendário de 500 Dias', description: 'Estude em 500 dias diferentes.', icon: 'folder', category: 'lendaria', target: 500, metric: 'studyDays' },
  { id: 'generated-094', name: 'Calendário de 750 Dias', description: 'Estude em 750 dias diferentes.', icon: 'chart', category: 'lendaria', target: 750, metric: 'studyDays' },
  { id: 'generated-095', name: 'Calendário de 1000 Dias', description: 'Estude em 1000 dias diferentes.', icon: 'target', category: 'lendaria', target: 1000, metric: 'studyDays' },
  { id: 'generated-096', name: 'Arquivo de 1500 Revisões', description: 'Conclua 1500 revisões programadas.', icon: 'wand', category: 'lendaria', target: 1500, metric: 'reviewCount' },
  { id: 'generated-097', name: 'Arquivo de 2000 Revisões', description: 'Conclua 2000 revisões programadas.', icon: 'seedling', category: 'lendaria', target: 2000, metric: 'reviewCount' },
  { id: 'generated-098', name: 'Arquivo de 5000 Revisões', description: 'Conclua 5000 revisões programadas.', icon: 'book', category: 'lendaria', target: 5000, metric: 'reviewCount' },
  { id: 'generated-099', name: 'Mapa de 25 Matérias', description: 'Estude 25 matérias diferentes.', icon: 'clock', category: 'lendaria', target: 25, metric: 'studySubjects' },
  { id: 'generated-100', name: 'Mapa de 50 Matérias', description: 'Estude 50 matérias diferentes.', icon: 'calendar', category: 'lendaria', target: 50, metric: 'studySubjects' },
  { id: 'generated-101', name: 'Combo de 180 Dias', description: 'Mantenha uma sequência de 180 dias consecutivos.', icon: 'fire', category: 'lendaria', target: 180, metric: 'streak' },
  { id: 'generated-102', name: 'Combo de 270 Dias', description: 'Mantenha uma sequência de 270 dias consecutivos.', icon: 'repeat', category: 'lendaria', target: 270, metric: 'streak' },
  { id: 'generated-103', name: 'Combo de 500 Dias', description: 'Mantenha uma sequência de 500 dias consecutivos.', icon: 'medal', category: 'lendaria', target: 500, metric: 'streak' },
];

function contestNumber(value: number): string {
  return new Intl.NumberFormat('pt-BR').format(value);
}

function contestTarget(definition: AchievementDefinition): string {
  if (definition.metric === 'studyMinutes') {
    const hours = definition.target / 60;
    return hours >= 1 && Number.isInteger(hours)
      ? `${contestNumber(hours)} ${hours === 1 ? 'hora' : 'horas'}`
      : `${contestNumber(definition.target)} minutos`;
  }
  if (definition.metric === 'pagesRead') return `${contestNumber(definition.target)} páginas`;
  if (definition.metric === 'questionsAnswered') return `${contestNumber(definition.target)} questões`;
  if (definition.metric === 'studySessions') return `${contestNumber(definition.target)} sessões`;
  if (definition.metric === 'studyDays') return `${contestNumber(definition.target)} dias de estudo`;
  if (definition.metric === 'studySubjects') return `${contestNumber(definition.target)} matérias`;
  if (definition.metric === 'reviewCount') return `${contestNumber(definition.target)} revisões`;
  if (definition.metric === 'streak') return `${contestNumber(definition.target)} dias seguidos`;
  return contestNumber(definition.target);
}

const contestFlavors: Record<AchievementMetric, Array<{ title: string; description: string }>> = {
  studySessions: [
    { title: 'o edital foi encarado', description: 'O cronograma deixou de ser promessa e ganhou algumas horas de verdade.' },
    { title: 'sem pedir vista', description: 'O celular perdeu uma batalha e o material ganhou atenção.' },
    { title: 'a procrastinação recorreu', description: 'Até a desculpa do “começo amanhã” ficou sem argumento.' },
    { title: 'cafeína em ata', description: 'Mais uma sessão registrada e o café oficialmente virou material de apoio.' },
    { title: 'o pós-edital agradece', description: 'Cada sessão agora compõe uma preparação que a banca vai respeitar.' },
    { title: 'o cronograma não pediu exoneração', description: 'A rotina sobreviveu a mais uma rodada sem entrar com pedido de recurso.' },
  ],
  studyMinutes: [
    { title: 'a hora líquida apareceu', description: 'O relógio andou, mas desta vez levou conhecimento junto.' },
    { title: 'o café virou investimento', description: 'A cafeína já pode entrar na planilha de custos da preparação.' },
    { title: 'o edital ficou menos assustador', description: 'Ainda é grande, mas agora você já sabe onde começam as pegadinhas.' },
    { title: 'a cadeira pediu adicional', description: 'Até o móvel percebeu que essa preparação está ficando séria.' },
    { title: 'o modo concurseiro ativou', description: 'O tempo acumulado já rende mais que muitas promessas de segunda-feira.' },
    { title: 'o cronômetro virou testemunha', description: 'Há provas suficientes de que você realmente sentou para estudar.' },
  ],
  studyDays: [
    { title: 'o calendário colaborou', description: 'Alguns quadradinhos deixaram de ser decoração e passaram a contar história.' },
    { title: 'a segunda-feira perdeu o monopólio', description: 'A preparação apareceu em mais dias do que apenas no discurso.' },
    { title: 'a constância deu as caras', description: 'O hábito começou a aparecer sem precisar de convocação.' },
    { title: 'o mês ficou suspeito', description: 'Tem estudo demais no calendário para ser apenas uma fase.' },
    { title: 'o planejamento ganhou testemunhas', description: 'Agora existem datas suficientes para provar que não foi sorte.' },
    { title: 'o calendário pediu nomeação', description: 'A rotina ocupou tantos dias que já merece cargo efetivo.' },
  ],
  streak: [
    { title: 'sem sumir do mapa', description: 'Nem o domingo conseguiu interromper a sequência.' },
    { title: 'a banca já observa', description: 'Manter esse ritmo começa a parecer uma estratégia perigosa para os concorrentes.' },
    { title: 'o hábito tomou posse', description: 'A constância entrou em exercício e não pretende pedir afastamento.' },
    { title: 'a preguiça foi eliminada', description: 'Recurso negado: a preparação continuou no dia seguinte.' },
    { title: 'o cronograma ficou de pé', description: 'A sequência atravessou dias suficientes para sobreviver às desculpas tradicionais.' },
    { title: 'o edital sentiu a pressão', description: 'Uma sequência dessas já merece uma questão discursiva sobre disciplina.' },
  ],
  reviewCount: [
    { title: 'a memória foi convocada', description: 'O conteúdo voltou para depor antes que o esquecimento apresentasse recurso.' },
    { title: 'a revisão voltou para cobrar', description: 'Porque esquecer uma vez é normal; insistir no erro é estratégia arriscada.' },
    { title: 'o conteúdo não fugiu', description: 'A matéria tentou se esconder, mas foi localizada e revisada.' },
    { title: 'a banca perdeu uma pegadinha', description: 'Cada revisão reduz um pouco o espaço disponível para o susto no dia da prova.' },
    { title: 'o esquecimento foi intimado', description: 'A memória recebeu prazo e, desta vez, compareceu à audiência.' },
    { title: 'o ciclo fechou sem recurso', description: 'Revisar, lembrar e repetir: o trio que nenhum edital consegue anular.' },
  ],
  reviewDays: [
    { title: 'a revisão ocupou a agenda', description: 'O calendário ganhou compromisso e a memória agradeceu.' },
    { title: 'o conteúdo bateu ponto', description: 'Revisar em dias diferentes virou parte oficial da rotina.' },
    { title: 'a banca perdeu o fator surpresa', description: 'A matéria reapareceu tantas vezes que já não assusta mais.' },
  ],
  studySubjects: [
    { title: 'o currículo ganhou matérias', description: 'O seu plano de estudos já tem mais variedade que muito edital extenso.' },
    { title: 'o edital ficou poliglota', description: 'Mais uma área dominada, ou pelo menos devidamente fichada.' },
    { title: 'a grade saiu do básico', description: 'A preparação ganhou novas frentes sem abandonar a velha cafeína.' },
    { title: 'o plano pediu uma estante', description: 'Já são assuntos suficientes para fazer o material ocupar território.' },
    { title: 'a banca perdeu o elemento surpresa', description: 'Conhecer mais áreas deixa menos espaço para aquela questão inesperada.' },
    { title: 'o concurseiro virou polímata', description: 'O conhecimento se espalhou tanto que quase precisa de um mapa.' },
  ],
  pagesRead: [
    { title: 'o PDF pediu arrego', description: 'A pilha de páginas já considera você uma ameaça operacional.' },
    { title: 'a lombada entrou em crise', description: 'O material foi consultado tantas vezes que já merece plano de carreira.' },
    { title: 'virou material de referência', description: 'Você já reconhece a banca pelo estilo, pela fonte e quase pelo cheiro do PDF.' },
    { title: 'o marca-texto pediu férias', description: 'Até as cores usadas nas anotações já contam uma história de preparação.' },
    { title: 'a biblioteca abriu sindicância', description: 'O volume de leitura passou do ponto em que parecia apenas curiosidade.' },
    { title: 'o edital ganhou páginas favoritas', description: 'Alguns trechos já são tão conhecidos que poderiam cair de memória.' },
  ],
  questionsAnswered: [
    { title: 'uma alternativa por vez', description: 'A banca tentou, mas você transformou a pegadinha em experiência de vida.' },
    { title: 'a casca de banana foi catalogada', description: 'Cada erro agora serve para tropeçar com mais elegância na próxima tentativa.' },
    { title: 'o chute ganhou método', description: 'Até quando a dúvida apareceu, ela encontrou alguém mais preparado.' },
    { title: 'a banca perdeu o sorriso', description: 'A quantidade de questões resolvidas já começa a reduzir o fator surpresa.' },
    { title: 'o gabarito foi interrogado', description: 'As alternativas passaram por uma investigação que não terminou em recurso.' },
    { title: 'a prova pediu intervalo', description: 'Foram tantas questões que até a banca precisou respirar antes de inventar outra pegadinha.' },
  ],
};

function contestFlavor(definition: AchievementDefinition): { title: string; description: string } {
  const options = contestFlavors[definition.metric];
  const seed = [...definition.id].reduce((total, character) => total + character.charCodeAt(0), 0);
  return options[seed % options.length];
}

function withContestHumor(definition: AchievementDefinition): AchievementDefinition {
  const target = contestTarget(definition);
  const originalName = definition.name;
  const flavor = contestFlavor(definition);

  switch (definition.metric) {
    case 'studySessions':
      return {
        ...definition,
        name: definition.target === 1 ? 'O edital foi aberto — e agora?' : `${target}: ${flavor.title}`,
        description: definition.target === 1
          ? 'O importante é começar antes que o cronograma vire peça de decoração.'
          : flavor.description,
      };
    case 'studyMinutes':
      return {
        ...definition,
        name: definition.target === 60 ? 'Uma hora líquida, zero arrependimentos' : `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    case 'studyDays':
      return {
        ...definition,
        name: definition.target === 3 ? 'Três dias sem abandonar o projeto' : `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    case 'streak':
      return {
        ...definition,
        name: `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    case 'reviewCount':
      return {
        ...definition,
        name: definition.target === 1 ? 'A revisão voltou para cobrar' : `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    case 'studySubjects':
      return {
        ...definition,
        name: `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    case 'pagesRead':
      return {
        ...definition,
        name: `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    case 'questionsAnswered':
      return {
        ...definition,
        name: `${target}: ${flavor.title}`,
        description: flavor.description,
      };
    default:
      return {
        ...definition,
        name: `${originalName} — sem pedir recurso`,
        description: `${definition.description} E, desta vez, sem precisar entrar com recurso.`,
      };
  }
}

export const achievementDefinitions: AchievementDefinition[] = [
  ...coreAchievementDefinitions,
  ...generatedAchievementDefinitions,
].map(withContestHumor);

function normalizeDate(value?: string): string | undefined {
  if (!value) return undefined;
  const date = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : undefined;
}

function studyDate(record: StudyRecord): string | undefined {
  return normalizeDate(record.date);
}

function sortedStudyRecords(records: StudyRecord[]): StudyRecord[] {
  return [...records]
    .filter(record => studyDate(record))
    .sort((a, b) => (studyDate(a) || '').localeCompare(studyDate(b) || ''));
}

function sortedReviewDates(records: ReviewRecord[]): string[] {
  return records
    .filter(record => record.completedDate)
    .map(record => normalizeDate(record.completedDate))
    .filter((date): date is string => Boolean(date))
    .sort();
}

function distinctSortedDates(dates: string[]): string[] {
  return [...new Set(dates)].sort();
}

function longestStreak(dates: string[]): { value: number; date?: string } {
  const uniqueDates = distinctSortedDates(dates);
  let longest = 0;
  let current = 0;
  let previous: Date | undefined;
  let unlockDate: string | undefined;

  for (const dateValue of uniqueDates) {
    const currentDate = new Date(`${dateValue}T12:00:00`);
    const isNextDay = previous && (currentDate.getTime() - previous.getTime()) === 24 * 60 * 60 * 1000;
    current = isNextDay ? current + 1 : 1;
    if (current > longest) {
      longest = current;
      unlockDate = dateValue;
    }
    previous = currentDate;
  }

  return { value: longest, date: unlockDate };
}

function firstDateAtThreshold(values: Array<{ date: string; value: number }>, target: number): string | undefined {
  for (const item of values) {
    if (item.value >= target) return item.date;
  }
  return undefined;
}

export function calculateAchievementProgress(
  studyRecords: StudyRecord[],
  reviewRecords: ReviewRecord[],
): AchievementProgress[] {
  const orderedStudies = sortedStudyRecords(studyRecords);
  const studyDates = orderedStudies.map(studyDate).filter((date): date is string => Boolean(date));
  const distinctStudyDates = distinctSortedDates(studyDates);
  const subjects = distinctSortedDates(
    orderedStudies.map(record => record.subject.trim().toLocaleLowerCase()).filter(Boolean),
  );
  const reviewDates = sortedReviewDates(reviewRecords);
  const studyMinutesByDate: Array<{ date: string; value: number }> = [];
  const sessionCountByDate: Array<{ date: string; value: number }> = [];
  const reviewCountByDate: Array<{ date: string; value: number }> = [];
  const pagesReadByDate: Array<{ date: string; value: number }> = [];
  const questionsAnsweredByDate: Array<{ date: string; value: number }> = [];
  let totalMinutes = 0;
  let totalSessions = 0;
  let totalReviews = 0;
  let totalPagesRead = 0;
  let totalQuestionsAnswered = 0;

  for (const record of orderedStudies) {
    const date = studyDate(record);
    if (!date) continue;
    totalMinutes += Math.max(0, record.studyTime || 0) / 60000;
    totalSessions += 1;
    studyMinutesByDate.push({ date, value: totalMinutes });
    sessionCountByDate.push({ date, value: totalSessions });
    totalPagesRead += Math.max(0, getPagesRead(record));
    pagesReadByDate.push({ date, value: totalPagesRead });
    const legacyQuestionTotal = (Number(record.correctQuestions) || 0) + (Number(record.incorrectQuestions) || 0);
    const recordedQuestionTotal = Number(record.questions?.total) || 0;
    totalQuestionsAnswered += Math.max(0, legacyQuestionTotal, recordedQuestionTotal);
    questionsAnsweredByDate.push({ date, value: totalQuestionsAnswered });
  }

  for (const date of reviewDates) {
    totalReviews += 1;
    reviewCountByDate.push({ date, value: totalReviews });
  }

  const streak = longestStreak(studyDates);
  const values: Record<AchievementMetric, number> = {
    studySessions: totalSessions,
    studyMinutes: Math.floor(totalMinutes),
    studyDays: distinctStudyDates.length,
    studySubjects: subjects.length,
    reviewCount: totalReviews,
    reviewDays: distinctSortedDates(reviewDates).length,
    streak: streak.value,
    pagesRead: totalPagesRead,
    questionsAnswered: totalQuestionsAnswered,
  };

  return achievementDefinitions.map(definition => {
    let calculatedUnlockDate: string | undefined;
    if (definition.metric === 'streak') {
      calculatedUnlockDate = streak.value >= definition.target ? streak.date : undefined;
    } else if (definition.metric === 'studyMinutes') {
      calculatedUnlockDate = firstDateAtThreshold(studyMinutesByDate, definition.target);
    } else if (definition.metric === 'pagesRead') {
      calculatedUnlockDate = firstDateAtThreshold(pagesReadByDate, definition.target);
    } else if (definition.metric === 'questionsAnswered') {
      calculatedUnlockDate = firstDateAtThreshold(questionsAnsweredByDate, definition.target);
    } else if (definition.metric === 'studySessions') {
      calculatedUnlockDate = firstDateAtThreshold(sessionCountByDate, definition.target);
    } else if (definition.metric === 'reviewCount') {
      calculatedUnlockDate = firstDateAtThreshold(reviewCountByDate, definition.target);
    } else if (definition.metric === 'studyDays') {
      calculatedUnlockDate = distinctStudyDates[definition.target - 1];
    } else if (definition.metric === 'studySubjects') {
      const subjectsByDate = new Set<string>();
      for (const record of orderedStudies) {
        const subject = record.subject.trim().toLocaleLowerCase();
        if (!subject) continue;
        subjectsByDate.add(subject);
        if (subjectsByDate.size >= definition.target) {
          calculatedUnlockDate = studyDate(record);
          break;
        }
      }
    }

    const progress = Math.min(definition.target, values[definition.metric]);
    return {
      definition,
      progress,
      unlocked: progress >= definition.target,
      calculatedUnlockDate,
    };
  });
}

export function readStoredAchievementUnlocks(): StoredAchievementUnlock[] {
  if (typeof window === 'undefined') return [];
  try {
    const parsed = JSON.parse(window.localStorage.getItem(ACHIEVEMENTS_STORAGE_KEY) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveStoredAchievementUnlocks(unlocks: StoredAchievementUnlock[]): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ACHIEVEMENTS_STORAGE_KEY, JSON.stringify(unlocks));
  }
}

export function mergeStoredAchievementUnlocks(
  progress: AchievementProgress[],
): { achievements: AchievementProgress[]; newlyUnlocked: AchievementProgress[]; initialized: boolean } {
  const stored = readStoredAchievementUnlocks();
  const initialized = typeof window !== 'undefined' && window.localStorage.getItem(ACHIEVEMENTS_INITIALIZED_KEY) === 'true';
  const currentlyUnlockedIds = new Set(
    progress.filter(item => item.unlocked).map(item => item.definition.id),
  );
  // O progresso atual é a fonte da verdade: se a meta deixou de ser atingida,
  // o registro persistido também deve ser removido para bloquear a conquista.
  const storedById = new Map(
    stored
      .filter(item => currentlyUnlockedIds.has(item.achievementId))
      .map(item => [item.achievementId, item]),
  );
  const newlyUnlocked: AchievementProgress[] = [];

  for (const item of progress) {
    if (!item.unlocked || storedById.has(item.definition.id)) continue;
    const unlock: StoredAchievementUnlock = {
      achievementId: item.definition.id,
      unlockedAt: item.calculatedUnlockDate || new Date().toISOString().slice(0, 10),
      progressAtUnlock: item.progress,
      retroactive: !initialized,
      notificationSent: !initialized,
    };
    storedById.set(item.definition.id, unlock);
    if (initialized) newlyUnlocked.push(item);
  }

  const unlocks = [...storedById.values()];
  saveStoredAchievementUnlocks(unlocks);
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(ACHIEVEMENTS_INITIALIZED_KEY, 'true');
  }

  return {
    achievements: progress.map(item => {
      const unlock = storedById.get(item.definition.id);
      return unlock
        ? { ...item, unlockedAt: unlock.unlockedAt, retroactive: unlock.retroactive, notificationSent: unlock.notificationSent }
        : item;
    }),
    newlyUnlocked,
    initialized,
  };
}

export function playAchievementSound(): void {
  if (typeof window === 'undefined') return;

  try {
    const AudioContextClass = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;

    const context = new AudioContextClass();
    const master = context.createGain();
    master.gain.setValueAtTime(0.0001, context.currentTime);
    master.gain.exponentialRampToValueAtTime(0.11, context.currentTime + 0.015);
    master.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + 0.62);
    master.connect(context.destination);

    [659.25, 783.99, 1046.5].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = index === 2 ? 'sine' : 'triangle';
      oscillator.frequency.value = frequency;
      oscillator.connect(master);
      oscillator.start(context.currentTime + index * 0.06);
      oscillator.stop(context.currentTime + 0.62);
    });

    window.setTimeout(() => void context.close(), 800);
  } catch {
    // Alguns navegadores bloqueiam AudioContext fora de uma interação do usuário.
  }
}
