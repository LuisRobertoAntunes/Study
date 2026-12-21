const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const ts = require('typescript');

const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'study-cycle-edit-'));

function loadTypeScriptModule(relativePath, fileName) {
  const sourcePath = path.resolve(__dirname, relativePath);
  const source = fs.readFileSync(sourcePath, 'utf8');
  const output = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  }).outputText;
  const outputPath = path.join(temporaryDirectory, fileName);
  fs.writeFileSync(outputPath, output, 'utf8');
  return require(outputPath);
}

try {
  const { calculateCycleProgressValues, filterCycleRecordsFromTimestamp, shouldBlockStudyRecordDate, splitRoundedMinutes } = loadTypeScriptModule('../src/lib/studyCycleProgress.ts', 'studyCycleProgress.cjs');
  const { buildManualCycleSnapshot } = loadTypeScriptModule('../src/lib/cyclePlanning.ts', 'cyclePlanning.cjs');
  const generationTimestamp = Date.parse('2026-11-25T12:00:00.000Z');
  const filteredRecords = filterCycleRecordsFromTimestamp([
    { id: `${generationTimestamp - 1000}-old`, date: '2026-11-25' },
    { id: `${generationTimestamp + 1000}-new`, date: '2026-11-25' },
    { id: 'legacy-same-day', date: '2026-11-25' },
    { id: 'legacy-next-day', date: '2026-11-26' },
  ], generationTimestamp, '2026-11-25', true);
  assert.deepEqual(filteredRecords.map(record => record.id), [
    `${generationTimestamp + 1000}-new`,
    'legacy-next-day',
  ], 'registros anteriores à edição não devem alimentar o progresso do ciclo novo');
  assert.equal(shouldBlockStudyRecordDate('2026-10-07', '2026-10-10', true, true), false,
    'editar um registro anterior à criação do ciclo deve ser permitido');
  assert.equal(shouldBlockStudyRecordDate('2026-10-07', '2026-10-10', true, false), true,
    'um novo registro que conta no planejamento não pode anteceder a criação do ciclo');
  assert.equal(shouldBlockStudyRecordDate('2026-10-07', '2026-10-10', false, false), false,
    'registros novos fora do planejamento podem ter data anterior ao ciclo');
  assert.deepEqual(splitRoundedMinutes(1439.6), { hours: 24, minutes: 0 },
    'minutos arredondados para 60 devem somar uma hora completa');
  assert.deepEqual(splitRoundedMinutes(1199.6), { hours: 20, minutes: 0 },
    'valores próximos de 20 horas devem ser apresentados como 20h00min');

  const editedCycle = [
    { id: 'law-a', subjectId: 'law', duration: 180 },
    { id: 'law-b', subjectId: 'law', duration: 180 },
    { id: 'new-subject', subjectId: 'history', duration: 180 },
  ];
  const futureRecords = [
    { subjectId: 'law', studyTime: 18 * 60 * 60 * 1000, countInPlanning: true, date: '2026-11-24' },
  ];

  const result = calculateCycleProgressValues(futureRecords, editedCycle, 3);
  assert.equal(result.numCompletedCycles, 5, 'dois ciclos novos devem somar aos três já concluídos');
  assert.equal(result.progressInCurrentCycle, 0, 'ciclos já completos não devem deixar progresso parcial');
  assert.equal(result.newSessionProgressMap['new-subject'], 0, 'matéria adicionada não herda progresso anterior');

  const partial = calculateCycleProgressValues([
    { subjectId: 'law', studyTime: 60 * 60 * 1000, countInPlanning: true, date: '2026-11-25' },
  ], editedCycle, 3);
  assert.equal(partial.numCompletedCycles, 3, 'a edição não reduz a contagem anterior');
  assert.equal(partial.newSessionProgressMap['new-subject'], 0, 'matéria sem estudo não deve herdar progresso de ciclos passados');
  assert.equal(partial.newSessionProgressMap['law-a'], 60, 'progresso futuro é atribuído à configuração editada');

  const orderingCycle = [
    { id: 'database-session', subjectId: 'database', duration: 120 },
    { id: 'development-session', subjectId: 'development', duration: 120 },
  ];
  const orderedProgress = calculateCycleProgressValues([
    { id: '1797000000000-database-history', subjectId: 'database', studyTime: 120 * 60000, countInPlanning: true, date: '2026-12-20' },
    { id: '1797000000001-development-history', subjectId: 'development', studyTime: 105 * 60000, countInPlanning: true, date: '2026-12-20' },
    { id: '1797874200670-later-database', subjectId: 'database', studyTime: 27 * 60000, countInPlanning: true, date: '2026-12-21' },
    { id: '1797855778221-earlier-development', subjectId: 'development', studyTime: 34 * 60000, countInPlanning: true, date: '2026-12-21' },
  ], orderingCycle);
  assert.equal(orderedProgress.numCompletedCycles, 1, 'o total global continua determinando o ciclo concluído');
  assert.equal(orderedProgress.progressInCurrentCycle, 46, 'o total restante do ciclo não muda com a ordenação');
  assert.equal(orderedProgress.newSessionProgressMap['development-session'], 19,
    'o excedente de Desenvolvimento é atribuído antes do registro posterior de Banco de Dados');
  assert.equal(orderedProgress.newSessionProgressMap['database-session'], 27,
    'o registro posterior de Banco de Dados fica integralmente no ciclo atual');

  const noCycle = calculateCycleProgressValues([], null, 3);
  assert.equal(noCycle.numCompletedCycles, 3, 'ausência de ciclo ativo não apaga a contagem arquivada');

  const snapshot = buildManualCycleSnapshot(
    [{ id: 7, subjectId: 'old-law-id', subject: 'Direito Penal', duration: 75, color: '#999999' }],
    [{ id: 'law-id', subject: 'Direito Penal', color: '#123456' }],
  );
  assert.equal(snapshot.sessions[0].subjectId, 'law-id', 'sessão manual antiga deve ser reassociada ao ID atual da matéria');
  assert.equal(snapshot.sessions[0].duration, 75, 'duração da sessão manual deve ser preservada');
  assert.equal(snapshot.sessions[0].color, '#123456', 'cor deve ser atualizada a partir do plano sem perder a sessão');
  assert.equal(snapshot.totalMinutes, 75, 'total do ciclo deve corresponder às sessões salvas');

  console.log('✓ edição preserva ciclos concluídos, isola progresso futuro e mantém sessões manuais');
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}
