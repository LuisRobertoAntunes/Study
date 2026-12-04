'use server';

import fs from 'fs/promises';
import path from 'path';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { EditalTopic, EditalSubject as Subject } from '@/context/DataContext';
import crypto from 'crypto';

export interface StudyRecord {
  id: string;
  date: string;
  subjectId: string; // Novo campo para o ID da matéria
  topicId?: string; // ID estável do tópico
  subject: string; // Manter por enquanto para compatibilidade e exibição
  topic: string;
  studyTime: number;
  questions?: { correct: number; total: number };
  /** Campos legados mantidos para leitura de planos antigos. */
  pagesRead?: number;
  correctQuestions?: number;
  incorrectQuestions?: number;
  pages: { start: number; end: number }[];
  videos: { title: string; start: string; end: string }[];
  material?: string;
  notes: string;
  category: string;
  reviewPeriods?: string[];
  teoriaFinalizada: boolean;
  countInPlanning: boolean;
}

export interface ReviewRecord {
  id: string;
  studyRecordId: string;
  scheduledDate: string;
  status: 'pending' | 'completed' | 'skipped';
  originalDate: string;
  subjectId: string; // Novo campo para o ID da matéria
  subject: string; // Manter por enquanto para compatibilidade e exibição
  topic: string;
  reviewPeriod: string;
  completedDate?: string;
  ignored?: boolean;
}

export interface SimuladoSubject {
  id: string; // ID único da matéria
  subjectName: string; // Nome da matéria
  weight: number;
  totalQuestions: number;
  correct: number;
  incorrect: number;
  color: string;
}

export interface SimuladoRecord {
  id: string;
  date: string;
  name: string;
  style: string;
  banca: string;
  timeSpent: string;
  subjects: SimuladoSubject[];
  comments: string;
}

export interface PlanData {
  name: string;
  observations: string;
  cargo?: string;
  edital?: string;
  banca?: string;
  data_prova?: string;
  nota_corte_alvo?: number;
  iconUrl?: string;
  subjects: Subject[];
  bancaTopicWeights?: {
    [subjectId: string]: { // Chave agora é o ID da matéria
      [topicText: string]: number;
    };
  };
  records?: StudyRecord[];
  reviewRecords?: ReviewRecord[];
  simuladoRecords?: SimuladoRecord[];
}

export interface StudyCycleData {
  studyCycle: any;
  studyHours: string;
  weeklyQuestionsGoal: string;
  currentProgressMinutes: number;
  sessionProgressMap: { [key: string]: number };
  reminderNotes: any[];
  studyDays: string[];
  completedCycles?: number;
  cycleGenerationTimestamp?: number | null;
  cycleCountBaseline?: number | null;
  cycleCreationSettings?: {
    mode: 'guided' | 'manual';
    selectedSubjects: string[];
    subjectSettings?: { [subjectId: string]: { importance: number; knowledge: number } };
    minSession?: string;
    maxSession?: string;
  } | null;
}

async function getUserDataDirectory(): Promise<string> {
  const session = await getServerSession(authOptions);
  if (!session || !session.user || !session.user.id) {
    throw new Error('Usuário não autenticado.');
  }
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  const userDir = path.join(dataDir, session.user.id);
  await fs.mkdir(userDir, { recursive: true });
  return userDir;
}

export async function saveStudyCycleToFile(planFileName: string, cycleData: StudyCycleData): Promise<{ success: boolean; error?: string }> {
  if (!planFileName) {
    return { success: false, error: 'Nome do arquivo do plano não fornecido.' };
  }
  const cycleFileName = planFileName.replace('.json', '.cycle.json');
  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, cycleFileName);
  try {
    await fs.writeFile(filePath, JSON.stringify(cycleData, null, 2), 'utf-8');
    return { success: true };
  } catch (error) {
    console.error(`Erro ao salvar o arquivo do ciclo ${cycleFileName}:`, error);
    return { success: false, error: 'Falha ao salvar o ciclo de estudos.' };
  }
}

export async function getStudyCycleFromFile(planFileName: string): Promise<StudyCycleData | null> {
  if (!planFileName) return null;
  const cycleFileName = planFileName.replace('.json', '.cycle.json');
  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, cycleFileName);
  try {
    await fs.access(filePath);
    const fileContent = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code !== 'ENOENT') {
      console.error(`Erro ao ler o arquivo do ciclo ${cycleFileName}:`, error);
    }
    return null;
  }
}

export async function deleteStudyCycleFile(planFileName: string): Promise<{ success: boolean; error?: string }> {
  if (!planFileName) {
    return { success: false, error: 'Nome do arquivo do plano não fornecido.' };
  }
  const cycleFileName = planFileName.replace('.json', '.cycle.json');
  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, cycleFileName);
  try {
    await fs.access(filePath);
    await fs.unlink(filePath);
    return { success: true };
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return { success: true };
    }
    console.error(`Erro ao deletar o arquivo do ciclo ${cycleFileName}:`, error);
    return { success: false, error: 'Falha ao deletar o arquivo do ciclo.' };
  }
}

export async function getJsonFiles(): Promise<string[]> {
  const dataDir = await getUserDataDirectory();
  try {
    const files = await fs.readdir(dataDir);
    return files.filter(file => file.endsWith('.json') && !file.endsWith('.cycle.json'));
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
      return [];
    }
    console.error('Failed to read data directory:', error);
    return [];
  }
}

export async function deleteJsonFile(fileName: string): Promise<void> {
  const dataDir = await getUserDataDirectory();
  const filePath = path.join(dataDir, fileName);
  try {
    await fs.unlink(filePath);
    console.log(`Successfully deleted ${fileName}`);
  } catch (error) {
    console.error(`Error deleting file ${fileName}:`, error);
    throw new Error(`Failed to delete plan: ${fileName}`);
  }
}

export async function getJsonContent(fileName: string) {
  if (!fileName || typeof fileName !== 'string' || fileName.trim() === '') {
    console.error('getJsonContent called with invalid fileName:', fileName);
    return null;
  }
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    const fileContent = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(fileContent);
  } catch (error) {
    console.error(`Error reading ${fileName}:`, error);
    return null;
  }
}

export async function saveStudyRecord(fileName: string, record: StudyRecord): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    let planData: PlanData = await fs.access(filePath).then(async () => {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent);
    }).catch(() => ({ name: '', observations: '', subjects: [] }));
    if (!planData.records) planData.records = [];
    const existingIndex = planData.records.findIndex(r => r.id === record.id);
    if (existingIndex >= 0) {
      planData.records[existingIndex] = record;
    } else {
      planData.records.push(record);
    }
    await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
  } catch (error) {
    console.error('Error saving study record:', error);
    throw error;
  }
}

export async function getStudyRecords(fileName: string): Promise<StudyRecord[]> {
  try {
    const planData = await getJsonContent(fileName);
    return planData?.records || [];
  } catch (error) {
    console.error('Error reading study records:', error);
    return [];
  }
}

export async function saveReviewRecord(fileName: string, record: ReviewRecord): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    const planData: PlanData = await fs.access(filePath).then(async () => {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent);
    }).catch(() => ({ name: '', observations: '', subjects: [] }));
    if (!planData.reviewRecords) planData.reviewRecords = [];
    const existingIndex = planData.reviewRecords.findIndex(r => r.id === record.id);
    if (existingIndex >= 0) {
      planData.reviewRecords[existingIndex] = record;
    } else {
      planData.reviewRecords.push(record);
    }
    await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
  } catch (error) {
    console.error('Error saving review record:', error);
    throw error;
  }
}

export async function getReviewRecords(fileName: string): Promise<ReviewRecord[]> {
  try {
    const planData = await getJsonContent(fileName);
    return planData?.reviewRecords || [];
  } catch (error) {
    console.error('Error reading review records:', error);
    return [];
  }
}

export async function saveSimuladoRecord(fileName: string, record: SimuladoRecord): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    let planData: PlanData = await fs.access(filePath).then(async () => {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent);
    }).catch(() => ({ name: '', observations: '', subjects: [] }));
    if (!planData.simuladoRecords) planData.simuladoRecords = [];
    const existingIndex = planData.simuladoRecords.findIndex(r => r.id === record.id);
    if (existingIndex >= 0) {
      planData.simuladoRecords[existingIndex] = record;
    } else {
      planData.simuladoRecords.push(record);
    }
    await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
  } catch (error) {
    console.error('Error saving simulado record:', error);
    throw error;
  }
}

export async function getSimuladoRecords(fileName: string): Promise<SimuladoRecord[]> {
  try {
    const planData = await getJsonContent(fileName);
    return planData?.simuladoRecords || [];
  } catch (error) {
    console.error('Error reading simulado records:', error);
    return [];
  }
}

export async function migrateStudyRecordIds(fileName: string) {
  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, fileName);
  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    const data = JSON.parse(fileContent);
    if (!data || !Array.isArray(data.records)) return { success: true, migrated: false };
    let recordsChanged = false;
    const updatedRecords = data.records.map((record: any) => {
      if (!record.id) {
        recordsChanged = true;
        return { ...record, id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}-migrated` };
      }
      return record;
    });
    if (recordsChanged) {
      data.records = updatedRecords;
      await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
    }
    return { success: true, migrated: false };
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return { success: true, migrated: false };
    console.error(`Error migrating IDs for ${fileName}:`, error);
    return { success: false, error: (error as Error).message };
  }
}

export async function deleteStudyRecordAction(fileName: string, recordId: string): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    let planData: PlanData | null = await getJsonContent(fileName);
    if (planData && planData.records) {
      const initialLength = planData.records.length;
      planData.records = planData.records.filter(r => r.id !== recordId);
      if (planData.records.length < initialLength) {
        if (planData.reviewRecords) {
          planData.reviewRecords = planData.reviewRecords.filter(rr => rr.studyRecordId !== recordId);
        }
        await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
      }
    }
  } catch (error) {
    console.error('Error deleting study record:', error);
    throw error;
  }
}

export async function deleteReviewRecordAction(fileName: string, reviewId: string): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    let planData: PlanData | null = await getJsonContent(fileName);
    if (planData && planData.reviewRecords) {
      const initialLength = planData.reviewRecords.length;
      planData.reviewRecords = planData.reviewRecords.filter(r => r.id !== reviewId);
      if (planData.reviewRecords.length < initialLength) {
        await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
      }
    }
  } catch (error) {
    console.error('Error deleting review record:', error);
    throw error;
  }
}

export async function createPlanFile(formData: FormData): Promise<{ success: boolean; fileName?: string; error?: string }> {
  const planName = formData.get('name') as string;
  const observations = formData.get('observations') as string;
  const cargo = (formData.get('cargo') as string) || '';
  const edital = (formData.get('edital') as string) || '';
  const imageFile = formData.get('image') as File;
  if (!planName || planName.trim() === '') return { success: false, error: 'O nome do plano não pode estar vazio.' };
  const sanitizedPlanName = planName.trim().toLowerCase().replace(/\s+/g, '-');
  const jsonFileName = `${sanitizedPlanName}.json`;
  const userDir = await getUserDataDirectory();
  const jsonFilePath = path.join(userDir, jsonFileName);
  try {
    await fs.access(jsonFilePath);
    return { success: false, error: `O plano '${planName}' já existe.` };
  } catch (error: unknown) {
    if (error instanceof Error && 'code' in error && error.code !== 'ENOENT') {
      console.error('Erro ao verificar arquivo existente:', error);
      return { success: false, error: 'Erro interno do servidor.' };
    }
  }
  let iconUrl: string | undefined = undefined;
  if (imageFile && imageFile.size > 0) {
    try {
      const buffer = Buffer.from(await imageFile.arrayBuffer());
      iconUrl = `data:${imageFile.type};base64,${buffer.toString('base64')}`;
    } catch (error) {
      console.error('Erro ao converter imagem para Base64:', error);
      return { success: false, error: 'Falha ao processar a imagem do plano.' };
    }
  }
  const planContent: PlanData = {
    name: planName.trim(),
    observations: observations.trim(),
    cargo: cargo.trim(),
    edital: edital.trim(),
    iconUrl: iconUrl,
    subjects: [],
    records: [],
    reviewRecords: [],
  };
  const initialJsonContent = JSON.stringify(planContent, null, 2);
  try {
    await fs.writeFile(jsonFilePath, initialJsonContent, 'utf-8');
    return { success: true, fileName: jsonFileName };
  } catch (error) {
    console.error(`Erro ao criar o arquivo do plano ${jsonFileName}:`, error);
    return { success: false, error: 'Falha ao criar o arquivo do plano.' };
  }
}

export async function updatePlanFile(fileName: string, updatedData: Partial<PlanData>): Promise<{ success: boolean; error?: string }> {
  if (!fileName || fileName.trim() === '') return { success: false, error: 'File name cannot be empty.' };
  const jsonFileName = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  const userDir = await getUserDataDirectory();
  const jsonFilePath = path.join(userDir, jsonFileName);
  try {
    const fileContent = await fs.readFile(jsonFilePath, 'utf-8');
    const currentData: PlanData = JSON.parse(fileContent);
    const newData = { ...currentData, ...updatedData };
    const updatedContent = JSON.stringify(newData, null, 2);
    await fs.writeFile(jsonFilePath, updatedContent, 'utf-8');
    return { success: true };
  } catch (error) {
    console.error(`Error updating plan file ${jsonFileName}:`, error);
    return { success: false, error: 'Failed to update the plan file.' };
  }
}

export async function deletePlanFile(fileName: string): Promise<{ success: boolean; error?: string }> {
  if (!fileName || fileName.trim() === '') return { success: false, error: 'File name cannot be empty.' };
  const jsonFileName = fileName.endsWith('.json') ? fileName : `${fileName}.json`;
  const userDir = await getUserDataDirectory();
  const jsonFilePath = path.join(userDir, jsonFileName);
  try {
    await fs.unlink(jsonFilePath);
    return { success: true };
  } catch (error) {
    console.error(`Error deleting plan file ${jsonFileName}:`, error);
    return { success: false, error: 'Failed to delete the plan file.' };
  }
}

export async function uploadImage(formData: FormData): Promise<{ success: boolean; iconUrl?: string; error?: string }> {
  const imageFile = formData.get('imageFile') as File;
  if (!imageFile || imageFile.size === 0) return { success: false, error: 'No image file provided.' };
  try {
    const buffer = Buffer.from(await imageFile.arrayBuffer());
    const iconUrl = `data:${imageFile.type};base64,${buffer.toString('base64')}`;
    return { success: true, iconUrl };
  } catch (error) {
    console.error('Error converting image to Base64:', error);
    return { success: false, error: 'Failed to process the image.' };
  }
}

export async function updateSimuladoRecord(fileName: string, record: SimuladoRecord): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    let planData: PlanData = await fs.access(filePath).then(async () => {
      const fileContent = await fs.readFile(filePath, 'utf-8');
      return JSON.parse(fileContent);
    }).catch(() => ({ name: '', observations: '', subjects: [] }));
    if (!planData.simuladoRecords) planData.simuladoRecords = [];
    const existingIndex = planData.simuladoRecords.findIndex(r => r.id === record.id);
    if (existingIndex >= 0) {
      planData.simuladoRecords[existingIndex] = record;
    } else {
      planData.simuladoRecords.push(record);
    }
    await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
  } catch (error) {
    console.error('Error updating simulado record:', error);
    throw error;
  }
}

export async function deleteSimuladoRecordAction(fileName: string, recordId: string): Promise<void> {
  try {
    const dataDir = await getUserDataDirectory();
    const filePath = path.join(dataDir, fileName);
    let planData: PlanData | null = await getJsonContent(fileName);
    if (planData && planData.simuladoRecords) {
      const initialLength = planData.simuladoRecords.length;
      planData.simuladoRecords = planData.simuladoRecords.filter(r => r.id !== recordId);
      if (planData.simuladoRecords.length < initialLength) {
        await fs.writeFile(filePath, JSON.stringify(planData, null, 2));
      }
    }
  } catch (error) {
    console.error('Error deleting simulado record:', error);
    throw error;
  }
}

export async function exportFullBackupAction(): Promise<any> {
  const dataDir = await getUserDataDirectory();
  const allFiles = await fs.readdir(dataDir);

  const allPlansData = [];
  const allCyclesData = [];

  for (const fileName of allFiles) {
    if (fileName.endsWith('.cycle.json')) {
      const cycleContent = await getJsonContent(fileName);
      if (cycleContent) {
        allCyclesData.push({ fileName: fileName, content: cycleContent });
      }
    } else if (fileName.endsWith('.json') && fileName.toUpperCase() !== 'USERS.JSON') {
      const planContent = await getJsonContent(fileName);
      if (planContent) {
        allPlansData.push({ fileName: fileName, content: planContent });
      }
    }
  }

  return { plans: allPlansData, cycles: allCyclesData };
}

export async function restoreFullBackupAction(backupData: {
  plans: { fileName: string, content: any }[],
  cycles?: { fileName: string, content: any }[],
  clientData?: Record<string, unknown>
}): Promise<{ success: boolean; error?: string }> {
  const dataDir = await getUserDataDirectory();
  let stagingDir: string | null = null;
  let previousDir: string | null = null;
  try {
    if (!backupData || !Array.isArray(backupData.plans) || (backupData.clientData !== undefined && (!backupData.clientData || typeof backupData.clientData !== 'object' || Array.isArray(backupData.clientData)))) {
      throw new Error("O backup está faltando a lista de 'planos' ou ela é inválida.");
    }

    const allEntries = [
      ...backupData.plans.map(entry => ({ ...entry, kind: 'plan' as const })),
      ...(backupData.cycles || []).map(entry => ({ ...entry, kind: 'cycle' as const })),
    ];
    const seenNames = new Set<string>();
    for (const entry of allEntries) {
      const fileName = entry?.fileName;
      if (typeof fileName !== 'string' || !fileName || fileName.trim() !== fileName || fileName.length > 240 ||
          fileName.includes('/') || fileName.includes('\\') || fileName.includes('\0') || fileName === '.' || fileName === '..' ||
          path.basename(fileName) !== fileName || fileName.toLowerCase() === 'users.json') {
        throw new Error('O backup contém um nome de arquivo inválido. Nenhum dado local foi alterado.');
      }
      if (entry.kind === 'cycle' ? !fileName.endsWith('.cycle.json') : (!fileName.endsWith('.json') || fileName.endsWith('.cycle.json'))) {
        throw new Error('O backup contém um arquivo incompatível. Nenhum dado local foi alterado.');
      }
      if (!entry.content || typeof entry.content !== 'object' || Array.isArray(entry.content)) {
        throw new Error('O backup contém um arquivo de dados inválido. Nenhum dado local foi alterado.');
      }
      const key = fileName.toLocaleLowerCase('en-US');
      if (seenNames.has(key)) throw new Error('O backup contém nomes de arquivo duplicados. Nenhum dado local foi alterado.');
      seenNames.add(key);

      const resolvedPath = path.resolve(dataDir, fileName);
      const relativePath = path.relative(dataDir, resolvedPath);
      if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
        throw new Error('O backup tentou acessar um caminho fora da pasta de dados. Nenhum dado local foi alterado.');
      }
    }

    stagingDir = path.join(dataDir, `.study-restore-${crypto.randomUUID()}`);
    previousDir = path.join(dataDir, `.study-previous-${crypto.randomUUID()}`);
    await fs.mkdir(stagingDir, { recursive: false });
    await fs.mkdir(previousDir, { recursive: false });
    for (const entry of allEntries) {
      await fs.writeFile(path.join(stagingDir, entry.fileName), JSON.stringify(entry.content, null, 2), 'utf-8');
    }

    const existingEntries = await fs.readdir(dataDir, { withFileTypes: true });
    const existingFiles = existingEntries
      .filter(entry => entry.isFile() && (entry.name.endsWith('.json') || entry.name.endsWith('.cycle.json')))
      .map(entry => entry.name);
    const movedOldFiles: string[] = [];
    const installedFiles: string[] = [];
    try {
      for (const fileName of existingFiles) {
        await fs.rename(path.join(dataDir, fileName), path.join(previousDir, fileName));
        movedOldFiles.push(fileName);
      }
      for (const entry of allEntries) {
        await fs.rename(path.join(stagingDir, entry.fileName), path.join(dataDir, entry.fileName));
        installedFiles.push(entry.fileName);
      }
    } catch (writeError) {
      for (const fileName of installedFiles) await fs.rm(path.join(dataDir, fileName), { force: true });
      for (const fileName of movedOldFiles) {
        await fs.rename(path.join(previousDir, fileName), path.join(dataDir, fileName));
      }
      throw writeError;
    }

    await fs.rm(previousDir, { recursive: true, force: true });
    await fs.rm(stagingDir, { recursive: true, force: true });
    stagingDir = null;
    previousDir = null;

    return { success: true };
  } catch (error: any) {
    if (stagingDir) await fs.rm(stagingDir, { recursive: true, force: true }).catch(() => undefined);
    if (previousDir) await fs.rm(previousDir, { recursive: true, force: true }).catch(() => undefined);
    console.error('Erro durante a restauração do backup:', error);
    return { success: false, error: error.message || 'Falha ao restaurar o backup.' };
  }
}

export async function clearAllDataAction(): Promise<{ success: boolean; error?: string }> {
  const dataDir = await getUserDataDirectory();
  try {
    const existingFiles = await fs.readdir(dataDir);
    for (const file of existingFiles) {
      if (file.endsWith('.json') || file.endsWith('.cycle.json')) {
        await fs.unlink(path.join(dataDir, file));
      }
    }
    return { success: true };
  } catch (error: any) {
    console.error('Error clearing all data:', error);
    return { success: false, error: error.message || 'Failed to clear all data.' };
  }
}

export async function exportAllDataAction(): Promise<any> {
  const dataDir = await getUserDataDirectory();
  const planFiles = await getJsonFiles();
  const allPlansData = [];
  for (const fileName of planFiles) {
    const planContent = await getJsonContent(fileName);
    if (planContent) {
      allPlansData.push({ fileName: fileName, content: planContent });
    }
  }
  return { plans: allPlansData };
}

export async function renameSubjectAction(
  fileName: string,
  subjectId: string,
  newSubjectName: string
): Promise<{ success: boolean; error?: string; oldSubjectName?: string }> {
  if (!fileName || !subjectId || !newSubjectName) {
    return { success: false, error: 'Parâmetros inválidos para renomear matéria.' };
  }

  const userDir = await getUserDataDirectory();
  const jsonFilePath = path.join(userDir, fileName);
  const cycleFileName = fileName.replace('.json', '.cycle.json');
  const cycleFilePath = path.join(userDir, cycleFileName);

  try {
    // 1. Update the main plan file (.json)
    const fileContent = await fs.readFile(jsonFilePath, 'utf-8');
    const planData: PlanData = JSON.parse(fileContent);

    let oldSubjectName = ''; // Para fins de log e warnings

    // Find the subject by ID and update its name
    planData.subjects = planData.subjects.map(s => {
      if (s.id === subjectId) {
        oldSubjectName = s.subject; // Capture old name for logging
        return { ...s, subject: newSubjectName };
      }
      return s;
    });

    // Update subject in records (using subjectId for matching, newSubjectName for display)
    if (planData.records) {
      planData.records = planData.records.map(r =>
        r.subjectId === subjectId ? { ...r, subject: newSubjectName } : r
      );
    }

    // Update subject in reviewRecords (using subjectId for matching, newSubjectName for display)
    if (planData.reviewRecords) {
      planData.reviewRecords = planData.reviewRecords.map(rr =>
        rr.subjectId === subjectId ? { ...rr, subject: newSubjectName } : rr
      );
    }

    // Update subject in simuladoRecords (using subjectId for matching, newSubjectName for display)
    if (planData.simuladoRecords) {
      planData.simuladoRecords = planData.simuladoRecords.map(sr => ({
        ...sr,
        subjects: sr.subjects.map(ss =>
          ss.id === subjectId ? { ...ss, subjectName: newSubjectName } : ss
        ),
      }));
    }

    // bancaTopicWeights now uses subjectId as key, so no key renaming needed here
    // The values associated with subjectId remain the same.
    // The console.warn for oldSubjectName not found in bancaTopicWeights is no longer relevant
    // as the key is now stable (subjectId).

    await fs.writeFile(jsonFilePath, JSON.stringify(planData, null, 2), 'utf-8');

    // 2. Update the associated cycle file (.cycle.json)
    try {
      const cycleFileContent = await fs.readFile(cycleFilePath, 'utf-8');
      const cycleData: StudyCycleData = JSON.parse(cycleFileContent);

      if (cycleData.studyCycle) {
        cycleData.studyCycle = cycleData.studyCycle.map((session: any) =>
          session.subjectId === subjectId ? { ...session, subject: newSubjectName } : session
        );
      }
      await fs.writeFile(cycleFilePath, JSON.stringify(cycleData, null, 2), 'utf-8');
    } catch (cycleError: any) {
      if (cycleError.code !== 'ENOENT') { // Ignore if cycle file doesn't exist
        console.warn(`Aviso: Não foi possível atualizar o arquivo de ciclo para ${fileName}. Pode não existir.`, cycleError);
      }
    }

    return { success: true, oldSubjectName: oldSubjectName }; // Return old name for notification
  } catch (error: any) {
    console.error(`Erro ao renomear a matéria com ID '${subjectId}' para '${newSubjectName}' no arquivo ${fileName}:`, error);
    return { success: false, error: error.message || 'Falha ao renomear a matéria.' };
  }
}

export async function addOrUpdateSubjectAction(
  fileName: string,
  subjectData: { id?: string; subject: string; topics: EditalTopic[]; color: string; weight?: number }
): Promise<{ success: boolean; error?: string; subjectId?: string }> {
  if (!fileName || !subjectData || !subjectData.subject) {
    return { success: false, error: 'Parâmetros inválidos.' };
  }

  const ensureTopicIds = (topics: EditalTopic[]): EditalTopic[] => {
    return topics.map(t => ({
      ...t,
      id: t.id || crypto.randomUUID(),
      sub_topics: t.sub_topics ? ensureTopicIds(t.sub_topics) : t.sub_topics,
    }));
  };
  subjectData = { ...subjectData, topics: ensureTopicIds(subjectData.topics || []) };

  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, fileName);

  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    const planData: PlanData = JSON.parse(fileContent);

    const existingSubjectIndex = subjectData.id
      ? planData.subjects.findIndex(s => s.id === subjectData.id)
      : -1;

    if (existingSubjectIndex !== -1) {
      // Atualizar matéria existente
      planData.subjects[existingSubjectIndex] = {
        ...planData.subjects[existingSubjectIndex],
        ...subjectData
      };
      await fs.writeFile(filePath, JSON.stringify(planData, null, 2), 'utf-8');
      return { success: true, subjectId: subjectData.id };
    } else {
      // Adicionar nova matéria
      const newId = crypto.randomUUID();
      const newSubject: Subject = {
        id: newId,
        subject: subjectData.subject,
        color: subjectData.color,
        weight: subjectData.weight && subjectData.weight > 0 ? subjectData.weight : 1,
        topics: subjectData.topics,
      };
      planData.subjects.push(newSubject);
      await fs.writeFile(filePath, JSON.stringify(planData, null, 2), 'utf-8');
      return { success: true, subjectId: newId };
    }
  } catch (error: any) {
    console.error(`Erro ao salvar a matéria no arquivo ${fileName}:`, error);
    return { success: false, error: error.message || 'Falha ao salvar a matéria.' };
  }
}


export async function updateTopicWeightAction(
  fileName: string,
  subjectId: string,
  topicText: string,
  newWeight: number
): Promise<{ success: boolean; error?: string }> {
  if (!fileName || !subjectId || !topicText || newWeight === undefined) {
    return { success: false, error: 'Parâmetros inválidos.' };
  }

  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, fileName);

  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    const planData: PlanData = JSON.parse(fileContent);

    const subject = planData.subjects.find(s => s.id === subjectId);
    if (!subject) {
      return { success: false, error: `Matéria com ID '${subjectId}' não encontrada.` };
    }

    const findAndApplyWeight = (topics: EditalTopic[]): boolean => {
      for (const topic of topics) {
        if (topic.topic_text === topicText) {
          topic.userWeight = newWeight;
          return true;
        }
        if (topic.sub_topics && findAndApplyWeight(topic.sub_topics)) {
          return true;
        }
      }
      return false;
    };

    const found = findAndApplyWeight(subject.topics as EditalTopic[]);

    if (!found) {
      return { success: false, error: `Tópico '${topicText}' não encontrado na matéria com ID '${subjectId}'.` };
    }

    await fs.writeFile(filePath, JSON.stringify(planData, null, 2), 'utf-8');
    return { success: true };
  } catch (error: any) {
    console.error('Erro ao atualizar o peso do tópico:', error);
    return { success: false, error: error.message || 'Falha ao atualizar o peso do tópico.' };
  }
}

export async function migrateToSubjectIds(fileName: string): Promise<{ success: boolean; migrated: boolean; error?: string }> {
  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, fileName);

  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    const planData: PlanData = JSON.parse(fileContent);

    let needsMigration = false;
    if (!planData.subjects || planData.subjects.some(s => !s.id)) {
      needsMigration = true;
    }
    if (!needsMigration && planData.records?.some(r => !r.subjectId)) {
      needsMigration = true;
    }

    if (!needsMigration) {
      return { success: true, migrated: false };
    }

    console.log(`Migrando arquivo: ${fileName}`);

    const subjectName_to_Id = new Map<string, string>();

    planData.subjects = planData.subjects.map(subject => {
      if (!subject.id) {
        const newId = crypto.randomUUID();
        subjectName_to_Id.set(subject.subject, newId);
        return { ...subject, id: newId };
      } else {
        subjectName_to_Id.set(subject.subject, subject.id);
        return subject;
      }
    });

    if (planData.records) {
      planData.records = planData.records.map(record => {
        if (!record.subjectId && record.subject) {
          const subjectId = subjectName_to_Id.get(record.subject);
          if (subjectId) {
            return { ...record, subjectId };
          }
        }
        return record;
      });
    }

    if (planData.reviewRecords) {
      planData.reviewRecords = planData.reviewRecords.map(review => {
        if (!review.subjectId && review.subject) {
          const subjectId = subjectName_to_Id.get(review.subject);
          if (subjectId) {
            return { ...review, subjectId };
          }
        }
        return review;
      });
    }

    if (planData.bancaTopicWeights) {
      const newBancaTopicWeights: PlanData['bancaTopicWeights'] = {};
      for (const subjectName in planData.bancaTopicWeights) {
        const subjectId = subjectName_to_Id.get(subjectName);
        if (subjectId) {
          newBancaTopicWeights[subjectId] = planData.bancaTopicWeights[subjectName];
        }
      }
      planData.bancaTopicWeights = newBancaTopicWeights;
    }

    await fs.writeFile(filePath, JSON.stringify(planData, null, 2), 'utf-8');

    return { success: true, migrated: true };

  } catch (error: any) {
    if (error.code === 'ENOENT') {
      return { success: true, migrated: false }; // File doesn't exist, no migration needed
    }
    console.error(`Erro ao migrar para Subject IDs para o arquivo ${fileName}:`, error);
    return { success: false, migrated: false, error: error.message };
  }
}

export async function updateAllTopicWeightsAction(
  fileName: string,
  weightMap: { [subjectId: string]: { [topicText: string]: number } }
): Promise<{ success: boolean; error?: string }> {
  if (!fileName || !weightMap) {
    return { success: false, error: 'Parâmetros inválidos.' };
  }

  const userDir = await getUserDataDirectory();
  const filePath = path.join(userDir, fileName);

  try {
    const fileContent = await fs.readFile(filePath, 'utf-8');
    const planData: PlanData = JSON.parse(fileContent);

    for (const subjectId in weightMap) {
      const subject = planData.subjects.find(s => s.id === subjectId);
      if (subject) {
        const topicWeightsForSubject = weightMap[subjectId];
        const findAndApplyWeight = (topics: EditalTopic[]) => {
          for (const topic of topics) {
            if (topicWeightsForSubject[topic.topic_text] !== undefined) {
              topic.userWeight = topicWeightsForSubject[topic.topic_text];
            }
            if (topic.sub_topics) {
              findAndApplyWeight(topic.sub_topics);
            }
          }
        };
        findAndApplyWeight(subject.topics as EditalTopic[]);
      }
    }


    await fs.writeFile(filePath, JSON.stringify(planData, null, 2), 'utf-8');
    return { success: true };
  } catch (error: any) {
    console.error('Erro ao atualizar todos os pesos de tópicos:', error);
    return { success: false, error: error.message || 'Falha ao atualizar pesos de tópicos.' };
  }
}

// --- Sincronização de Aproveitamento entre Planos ---

function normalizeTopicText(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove acentos
    .replace(/[.,;:!?()\[\]"'-]/g, '') // remove pontuação comum
    .replace(/\s+/g, ' ')
    .trim();
}

interface FlatTopic {
  subjectId: string;
  subjectName: string;
  topicId?: string;
  topicText: string;
}

function flattenTopics(subjects: Subject[]): FlatTopic[] {
  const result: FlatTopic[] = [];
  const walk = (topics: EditalTopic[], subjectId: string, subjectName: string) => {
    for (const t of topics || []) {
      result.push({ subjectId, subjectName, topicId: t.id, topicText: t.topic_text });
      if (t.sub_topics && t.sub_topics.length > 0) {
        walk(t.sub_topics, subjectId, subjectName);
      }
    }
  };
  for (const s of subjects || []) {
    walk(s.topics || [], s.id, s.subject);
  }
  return result;
}

export interface TopicSyncPair {
  sourceSubjectId: string;
  sourceSubjectName: string;
  sourceTopicText: string;
  targetSubjectId: string;
  targetSubjectName: string;
  targetTopicText: string;
  targetTopicId?: string;
  recordCount: number;
  questionsCorrect: number;
  questionsTotal: number;
}

export interface UnmatchedTopic {
  subjectId: string;
  subjectName: string;
  topicText: string;
  recordCount: number;
}

export interface TopicSyncPreview {
  success: boolean;
  error?: string;
  matched: TopicSyncPair[];
  unmatchedSource: UnmatchedTopic[]; // tópicos de origem sem correspondência automática
  availableTargetTopics: { subjectId: string; subjectName: string; topicText: string }[]; // para vínculo manual
}

export async function getTopicSyncPreview(sourceFileName: string, targetFileName: string): Promise<TopicSyncPreview> {
  if (!sourceFileName || !targetFileName || sourceFileName === targetFileName) {
    return { success: false, error: 'Selecione um plano de origem diferente do plano de destino.', matched: [], unmatchedSource: [], availableTargetTopics: [] };
  }
  try {
    const [sourceData, targetData, sourceRecords] = await Promise.all([
      getJsonContent(sourceFileName),
      getJsonContent(targetFileName),
      getStudyRecords(sourceFileName),
    ]);
    if (!sourceData || !targetData) {
      return { success: false, error: 'Não foi possível ler um dos planos.', matched: [], unmatchedSource: [], availableTargetTopics: [] };
    }


    const subjectWordOverlap = (a: string, b: string): number => {
      const wordsA = new Set(a.split(' ').filter(w => w.length > 2));
      const wordsB = new Set(b.split(' ').filter(w => w.length > 2));
      let overlap = 0;
      for (const w of wordsA) if (wordsB.has(w)) overlap++;
      return overlap;
    };

    const topicSimilarity = (a: string, b: string): number => {
      const wordsA = new Set(normalizeTopicText(a).split(' ').filter(w => w.length > 2));
      const wordsB = new Set(normalizeTopicText(b).split(' ').filter(w => w.length > 2));
      if (wordsA.size === 0 || wordsB.size === 0) return 0;

      let overlap = 0;
      for (const word of wordsA) {
        if (wordsB.has(word)) overlap++;
      }
      return overlap / Math.max(wordsA.size, wordsB.size);
    };

    const sourceFlat = flattenTopics(sourceData.subjects || []);
    const targetFlat = flattenTopics(targetData.subjects || []);
    const usedTargetIndexes = new Set<number>();

    const matched: TopicSyncPair[] = [];
    const unmatchedSource: UnmatchedTopic[] = [];

    for (const sTopic of sourceFlat) {
      const normSubject = normalizeTopicText(sTopic.subjectName);
      const normTopic = normalizeTopicText(sTopic.topicText);

      let targetIndex = targetFlat.findIndex((tTopic, idx) =>
        !usedTargetIndexes.has(idx) &&
        tTopic.topicId && sTopic.topicId && tTopic.topicId === sTopic.topicId
      );

      if (targetIndex === -1) {
        // Primeiro tenta o texto exato do tópico. A matéria pode ter nome
        // totalmente diferente entre os planos e não deve participar do
        // critério principal de correspondência.
        const exactCandidates = targetFlat
          .map((tTopic, idx) => ({ tTopic, idx }))
          .filter(({ tTopic, idx }) => !usedTargetIndexes.has(idx) && normalizeTopicText(tTopic.topicText) === normTopic);

        if (exactCandidates.length > 0) {
          exactCandidates.sort((a, b) =>
            subjectWordOverlap(normalizeTopicText(b.tTopic.subjectName), normSubject) -
            subjectWordOverlap(normalizeTopicText(a.tTopic.subjectName), normSubject)
          );
          targetIndex = exactCandidates[0].idx;
        }
      }

      if (targetIndex === -1) {
        // Se o texto mudou levemente entre os editais, aceita a melhor
        // correspondência por palavras compartilhadas, sem exigir o mesmo
        // nome de matéria (ex.: Ciência da Computação -> Desenvolvimento).
        const similarCandidates = targetFlat
          .map((tTopic, idx) => ({
            tTopic,
            idx,
            similarity: topicSimilarity(sTopic.topicText, tTopic.topicText),
          }))
          .filter(({ idx, similarity }) => !usedTargetIndexes.has(idx) && similarity >= 0.5)
          .sort((a, b) => {
            if (b.similarity !== a.similarity) return b.similarity - a.similarity;
            return subjectWordOverlap(normalizeTopicText(b.tTopic.subjectName), normSubject) -
              subjectWordOverlap(normalizeTopicText(a.tTopic.subjectName), normSubject);
          });

        if (similarCandidates.length > 0) {
          targetIndex = similarCandidates[0].idx;
        }
      }

      const relatedRecords = sourceRecords.filter(r => r.subjectId === sTopic.subjectId && r.topic === sTopic.topicText);
      const questionsCorrect = relatedRecords.reduce((sum, r) => sum + (r.questions?.correct || 0), 0);
      const questionsTotal = relatedRecords.reduce((sum, r) => sum + (r.questions?.total || 0), 0);

      if (targetIndex !== -1) {
        usedTargetIndexes.add(targetIndex);
        const tTopic = targetFlat[targetIndex];
        matched.push({
          sourceSubjectId: sTopic.subjectId,
          sourceSubjectName: sTopic.subjectName,
          sourceTopicText: sTopic.topicText,
          targetSubjectId: tTopic.subjectId,
          targetSubjectName: tTopic.subjectName,
          targetTopicText: tTopic.topicText,
          targetTopicId: tTopic.topicId,
          recordCount: relatedRecords.length,
          questionsCorrect,
          questionsTotal,
        });
      } else if (relatedRecords.length > 0) {
        // só vale a pena listar como "órfão" se houver algo estudado ali
        unmatchedSource.push({
          subjectId: sTopic.subjectId,
          subjectName: sTopic.subjectName,
          topicText: sTopic.topicText,
          recordCount: relatedRecords.length,
        });
      }
    }

    const availableTargetTopics = targetFlat.map(t => ({ subjectId: t.subjectId, subjectName: t.subjectName, topicText: t.topicText }));

    return { success: true, matched, unmatchedSource, availableTargetTopics };
  } catch (error: any) {
    console.error('Erro ao gerar preview de sincronização:', error);
    return { success: false, error: error.message || 'Falha ao comparar os planos.', matched: [], unmatchedSource: [], availableTargetTopics: [] };
  }
}

export type SyncScope = 'topics' | 'questions' | 'hours' | 'all';

export async function syncPlanProgress(
  sourceFileName: string,
  targetFileName: string,
  pairs: { sourceSubjectId: string; sourceTopicText: string; targetSubjectId: string; targetSubjectName: string; targetTopicText: string; targetTopicId?: string }[],
  scope: SyncScope
): Promise<{ success: boolean; error?: string; syncedRecords: number; syncedTopics: number }> {
  if (!sourceFileName || !targetFileName || pairs.length === 0) {
    return { success: false, error: 'Nada para sincronizar.', syncedRecords: 0, syncedTopics: 0 };
  }
  try {
    const dataDir = await getUserDataDirectory();
    const targetPath = path.join(dataDir, targetFileName);

    const [sourceRecords, targetFileContent] = await Promise.all([
      getStudyRecords(sourceFileName),
      fs.readFile(targetPath, 'utf-8'),
    ]);
    const targetData: PlanData = JSON.parse(targetFileContent);
    if (!targetData.records) targetData.records = [];

    let syncedTopics = 0;
    const newRecords: StudyRecord[] = [];

    for (const pair of pairs) {
      const related = sourceRecords.filter(r => r.subjectId === pair.sourceSubjectId && r.topic === pair.sourceTopicText);
      if (related.length === 0) continue;
      syncedTopics++;

      if (scope === 'hours' || scope === 'all') {
        // Clona cada sessão individualmente, preservando datas e histórico do que foi estudado.
        // countInPlanning fica sempre false: essas datas são do plano de origem e não devem
        // interferir no cálculo de ciclo de estudos nem na constância do plano de destino.
        for (const r of related) {
          newRecords.push({
            ...r,
            id: crypto.randomUUID(),
            subjectId: pair.targetSubjectId,
            topicId: pair.targetTopicId,
            subject: pair.targetSubjectName,
            topic: pair.targetTopicText,
            questions: scope === 'all' ? r.questions : undefined,
            countInPlanning: false,
          });
        }
      } else {
        // 'topics' ou 'questions': um único registro-resumo, sem duplicar o histórico de horas/dia
        const mostRecentDate = related.reduce((latest, r) => (r.date > latest ? r.date : latest), related[0].date);
        const questionsCorrect = related.reduce((sum, r) => sum + (r.questions?.correct || 0), 0);
        const questionsTotal = related.reduce((sum, r) => sum + (r.questions?.total || 0), 0);

        newRecords.push({
          id: crypto.randomUUID(),
          date: mostRecentDate,
          subjectId: pair.targetSubjectId,
          topicId: pair.targetTopicId,
          subject: pair.targetSubjectName,
          topic: pair.targetTopicText,
          studyTime: 0,
          questions: scope === 'questions' && questionsTotal > 0 ? { correct: questionsCorrect, total: questionsTotal } : undefined,
          pages: [],
          videos: [],
          notes: '',
          category: 'Sincronizado',
          teoriaFinalizada: true,
          countInPlanning: false,
        });
      }
    }

    targetData.records.push(...newRecords);
    await fs.writeFile(targetPath, JSON.stringify(targetData, null, 2), 'utf-8');

    return { success: true, syncedRecords: newRecords.length, syncedTopics };
  } catch (error: any) {
    console.error('Erro ao sincronizar progresso entre planos:', error);
    return { success: false, error: error.message || 'Falha ao sincronizar.', syncedRecords: 0, syncedTopics: 0 };
  }
}
