import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '../../../lib/auth';
import fs from 'fs/promises';
import path from 'path';

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 100);
}

export async function POST(request: Request) {
  const session = await getServerSession(authOptions);
  const userId = session?.user?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Faça login para importar um plano.' }, { status: 401 });
  }

  let body: { jsonText?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'A solicitação não contém um JSON válido.' }, { status: 400 });
  }

  if (typeof body.jsonText !== 'string' || !body.jsonText.trim()) {
    return NextResponse.json({ error: 'O conteúdo JSON do plano é obrigatório.' }, { status: 400 });
  }
  if (Buffer.byteLength(body.jsonText, 'utf8') > 5 * 1024 * 1024) {
    return NextResponse.json({ error: 'O arquivo JSON excede o limite de 5 MB.' }, { status: 413 });
  }

  let data: unknown;
  try {
    data = JSON.parse(body.jsonText);
  } catch {
    return NextResponse.json({ error: 'O conteúdo não é um JSON válido.' }, { status: 400 });
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return NextResponse.json({ error: 'O JSON precisa representar um plano de estudos.' }, { status: 400 });
  }

  const plan = data as Record<string, unknown>;
  if (typeof plan.name !== 'string' || !plan.name.trim()) {
    return NextResponse.json({ error: 'O JSON não contém um nome de plano válido.' }, { status: 400 });
  }
  if (!Array.isArray(plan.subjects)) {
    return NextResponse.json({ error: 'O JSON não parece ser um plano: faltam as matérias. Para restaurar um backup completo, use a tela Backup.' }, { status: 400 });
  }

  const base = slugify(plan.name) || 'plano-importado';
  const dataDir = process.env.DATA_DIR || path.join(process.cwd(), 'data');
  const userDir = path.join(dataDir, userId);
  await fs.mkdir(userDir, { recursive: true });

  for (let index = 1; ; index += 1) {
    const fileName = `${base}${index === 1 ? '' : `-${index}`}.json`;
    const filePath = path.join(userDir, fileName);
    try {
      await fs.writeFile(filePath, JSON.stringify(plan, null, 2), { encoding: 'utf-8', flag: 'wx' });
      return NextResponse.json({ message: 'Plano importado com sucesso.', fileName, name: plan.name.trim() });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'EEXIST') continue;
      console.error('Erro ao gravar o plano importado:', error);
      return NextResponse.json({ error: 'Não foi possível salvar o plano importado.' }, { status: 500 });
    }
  }
}
