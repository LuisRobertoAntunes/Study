import type { StudyBackupPayload } from './cloudBackup';

type JsonRecord = Record<string, unknown>;
export type StudyMergeConflict = {
  type: 'record_conflict' | 'possible_duplicate' | 'item_conflict' | 'client_data_conflict';
  collection: string;
  key?: string;
  message: string;
  local?: unknown;
  remote?: unknown;
  resolution?: 'local' | 'remote' | 'both';
  resolvedAt?: string;
};
export type StudyTombstone = { collection: string; key: string; record: unknown };
export type StudyMergeResult = {
  payload: StudyBackupPayload;
  tombstones: StudyTombstone[];
  conflicts: StudyMergeConflict[];
};

const own = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const isObj = (v: unknown): v is JsonRecord => !!v && typeof v === 'object' && !Array.isArray(v);
// JSONB do Postgres pode devolver as chaves dos objetos em ordem diferente da
// serialização local. Comparar JSON.stringify diretamente tratava essa diferença
// de representação como edição simultânea e criava conflitos falsos.
const json = (value: unknown): string | undefined => {
  if (Array.isArray(value)) return `[${value.map(item => json(item) ?? 'null').join(',')}]`;
  if (isObj(value)) {
    return `{${Object.keys(value).filter(key => value[key] !== undefined).sort().map(key => `${JSON.stringify(key)}:${json(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
};
const clone = <T>(v: T): T => v === undefined ? v : JSON.parse(JSON.stringify(v));

function validate(value: unknown, label: string): asserts value is StudyBackupPayload {
  if (!isObj(value) || !Array.isArray(value.plans) || !isObj(value.clientData) || value.clientData.version !== 3 || (value.cycles !== undefined && !Array.isArray(value.cycles))) {
    throw new Error(`${label} must be a Study v3 backup payload`);
  }
  for (const name of ['plans', 'cycles'] as const) for (const item of ((Array.isArray(value[name]) ? value[name] : []) as unknown[])) {
    if (!isObj(item) || typeof item.fileName !== 'string' || !own(item, 'content')) throw new Error(`${label} contains an invalid ${name} entry`);
  }
}
const sortStable = <T>(values: T[]) => values.sort((a, b) => json(a).localeCompare(json(b)));
function syntheticId(key: string, value: unknown, occupied: Set<string>): string {
  const seed = `conflict:${key}:${json(value)}`;
  let id = seed, n = 1;
  while (occupied.has(id)) id = `${seed}:${n++}`;
  occupied.add(id); return id;
}
function recordKey(value: unknown): { key: string; stable: boolean } {
  if (isObj(value) && (typeof value.id === 'string' || typeof value.id === 'number')) return { key: `id:${value.id}`, stable: true };
  if (isObj(value)) {
    const date = value.date ?? value.createdAt ?? value.created_at;
    const subject = value.subject ?? value.topic ?? value.title;
    const metrics = ['duration', 'minutes', 'questions', 'correct', 'wrong', 'score', 'quantity', 'total'].filter(k => own(value, k)).map(k => [k, value[k]]);
    if (date != null && subject != null && metrics.length) return { key: `legacy:${json([date, subject, metrics])}`, stable: true };
  }
  return { key: `uncertain:${json(value)}`, stable: false };
}
function mergeRecordArray(base: unknown[], local: unknown[], remote: unknown[], collection: string, tombs: StudyTombstone[], conflicts: StudyMergeConflict[]): unknown[] {
  const maps = [base, local, remote].map(items => {
    const m = new Map<string, unknown[]>(); for (const r of items) { const x = recordKey(r); const k = x.stable ? x.key : `${x.key}:occurrence:${m.size}`; m.set(k, [...(m.get(k) ?? []), r]); } return m;
  });
  const [bm, lm, rm] = maps;
  const prior = new Map(tombs.filter(t => t.collection === collection).map(t => [t.key, t]));
  const legacyHint = (v: unknown) => isObj(v) ? [v.date ?? v.createdAt ?? v.created_at, v.subject ?? v.topic ?? v.title] : [];
  for (const lv of local) for (const rv of remote) {
    const lh = legacyHint(lv), rh = legacyHint(rv);
    if (lh[0] != null && lh[1] != null && json(lh) === json(rh) && json(lv) !== json(rv) && !recordKey(lv).stable && !recordKey(rv).stable) {
      conflicts.push({ type: 'possible_duplicate', collection, key: `legacy-hint:${json(lh)}`, message: 'Legacy records share date and subject/topic but lack enough metrics for safe matching; retained separately.', local: lv, remote: rv });
    }
  }
  const keys = new Set([...bm.keys(), ...lm.keys(), ...rm.keys(), ...prior.keys()]);
  const output: unknown[] = [];
  for (const key of [...keys].sort()) {
    const b = bm.get(key)?.[0], l = lm.get(key)?.[0], r = rm.get(key)?.[0], wasDeleted = prior.has(key);
    if (!b && !wasDeleted) {
      const vals = [...(lm.get(key) ?? []), ...(rm.get(key) ?? [])];
      if (!recordKey(vals[0]).stable) {
        output.push(...sortStable(vals));
        if (vals.length > 1) conflicts.push({ type: 'possible_duplicate', collection, key, message: 'Legacy records cannot be safely matched; retained separately.', local: vals[0], remote: vals[1] });
      } else if (vals.length === 1 || json(vals[0]) === json(vals[1])) output.push(vals[0]);
      else { output.push(...sortStable(vals)); }
      continue;
    }
    const baseline = b ?? prior.get(key)?.record;
    const lChanged = !!baseline && (!l || json(l) !== json(baseline));
    const rChanged = !!baseline && (!r || json(r) !== json(baseline));
    if (wasDeleted || (b && (!l || !r))) {
      const present = [l, r].filter(v => v !== undefined);
      for (const v of present) {
        if (b && json(v) === json(b)) continue;
        if (wasDeleted && json(v) === json(prior.get(key)?.record)) continue;
        const occupied = new Set([...keys]);
        const synthetic = syntheticId(key, v, occupied);
        output.push(isObj(v) ? { ...clone(v), id: synthetic } : { value: clone(v), id: synthetic });
        conflicts.push({ type: 'record_conflict', collection, key, message: 'A deleted record was modified on another side; retained as a conflict alternative.', local: l, remote: r });
      }
      if (b && !wasDeleted) tombs.push({ collection, key, record: clone(b) });
      continue;
    }
    if (l === undefined && r === undefined) continue;
    if (!l) { if (r && json(r) !== json(b)) output.push(r); else if (b) tombs.push({ collection, key, record: clone(b) }); continue; }
    if (!r) { if (json(l) !== json(b)) output.push(l); else if (b) tombs.push({ collection, key, record: clone(b) }); continue; }
    if (!lChanged && !rChanged) output.push(b);
    else if (lChanged && !rChanged) output.push(l);
    else if (!lChanged && rChanged) output.push(r);
    else if (json(l) === json(r)) output.push(l);
    else {
      output.push(r);
      const occupied = new Set([...keys, ...output.filter(isObj).map(x => String(x.id))]);
      const sid = syntheticId(key, l, occupied);
      output.push(isObj(l) ? { ...clone(l), id: sid } : { value: clone(l), id: sid });
      conflicts.push({ type: 'record_conflict', collection, key, message: 'Both sides changed the same record differently; remote kept as primary and local retained with a synthetic id.', local: l, remote: r });
    }
  }
  return sortStable(output);
}
function mergeContent(b: unknown, l: unknown, r: unknown, collection: string, tombs: StudyTombstone[], conflicts: StudyMergeConflict[]): unknown {
  if (!isObj(b) || !isObj(l) || !isObj(r)) return json(l) === json(r) ? clone(l) : json(l) === json(b) ? clone(r) : json(r) === json(b) ? clone(l) : clone(r);
  const out: JsonRecord = { ...clone(r) };
  const keys = new Set([...Object.keys(b), ...Object.keys(l), ...Object.keys(r)]);
  for (const k of keys) {
    const c = ['records', 'reviewRecords', 'simuladoRecords'].includes(k);
    if (c && Array.isArray(l[k]) && Array.isArray(r[k])) out[k] = mergeRecordArray(Array.isArray(b[k]) ? b[k] as unknown[] : [], l[k] as unknown[], r[k] as unknown[], `${collection}/${k}`, tombs, conflicts);
    else if (json(l[k]) === json(r[k])) { if (own(l, k)) out[k] = clone(l[k]); else delete out[k]; }
    else if (json(l[k]) === json(b[k])) { if (own(r, k)) out[k] = clone(r[k]); else delete out[k]; }
    else if (json(r[k]) === json(b[k])) { if (own(l, k)) out[k] = clone(l[k]); else delete out[k]; }
    else { out[k] = clone(r[k]); conflicts.push({ type: 'item_conflict', collection, key: k, message: 'Plan/cycle metadata conflict; remote value kept.' , local: l[k], remote: r[k] }); }
  }
  return out;
}
/** Nome da cópia preservada de um conflito: sufixo antes da extensão para continuar reconhecível. */
function conflictFileName(fileName: string, side: 'local' | 'remote') {
  const suffix = `.conflict-${side}`;
  if (fileName.endsWith('.cycle.json')) return `${fileName.slice(0, -'.cycle.json'.length)}${suffix}.cycle.json`;
  if (fileName.endsWith('.json')) return `${fileName.slice(0, -'.json'.length)}${suffix}.json`;
  return `${fileName}${suffix}`;
}
function mergeItems(kind: 'plans' | 'cycles', b: StudyBackupPayload, l: StudyBackupPayload, r: StudyBackupPayload, tombs: StudyTombstone[], conflicts: StudyMergeConflict[]) {
  const lists = [b[kind] ?? [], l[kind] ?? [], r[kind] ?? []];
  const idx = lists.map(xs => new Map(xs.map(x => [x.fileName, x])));
  const [bm, lm, rm] = idx;
  const prior = new Map(tombs.filter(t => t.collection === kind).map(t => [t.key, t]));
  const names = new Set([...bm.keys(), ...lm.keys(), ...rm.keys(), ...prior.keys()]);
  const result: Array<{fileName:string; content:unknown}> = [];
  for (const fileName of [...names].sort()) {
    const base = bm.get(fileName), local = lm.get(fileName), remote = rm.get(fileName);
    const wasDeleted = prior.has(fileName);
    if (wasDeleted) {
      const deletedBase = prior.get(fileName)?.record as { fileName: string; content: unknown } | undefined;
      for (const candidate of [local, remote]) {
        if (candidate && json(candidate) !== json(deletedBase)) {
          const variant = conflictFileName(fileName, candidate === local ? 'local' : 'remote');
          result.push({ ...clone(candidate), fileName: variant });
          conflicts.push({ type: 'item_conflict', collection: kind, key: fileName, message: 'A deleted plan/cycle was changed on another device; the changed copy is preserved under a conflict filename.', local, remote });
        }
      }
      continue;
    }
    if (!base) { if (local && remote && json(local) !== json(remote)) { result.push(clone(remote)); const variant = conflictFileName(fileName, 'local'); result.push({ ...clone(local), fileName: variant }); conflicts.push({ type:'item_conflict', collection:kind, key:fileName, message:'Concurrent same-filename additions; local preserved under conflict filename.',local,remote }); } else if (local ?? remote) result.push(clone(local ?? remote)); continue; }
    if (!local || !remote) {
      const survivor = local ?? remote;
      if (survivor && json(survivor) !== json(base)) {
        result.push({ ...clone(survivor), fileName: conflictFileName(fileName, local ? 'local' : 'remote') });
        tombs.push({ collection: kind, key: fileName, record: clone(base) });
        conflicts.push({ type:'item_conflict',collection:kind,key:fileName,message:'Deletion versus changed plan/cycle; changed copy retained.',local,remote });
      } else {
        tombs.push({ collection: kind, key: fileName, record: clone(base) });
      }
      continue;
    }
    const lc = json(local) !== json(base), rc = json(remote) !== json(base);
    if (!lc) result.push({ ...clone(remote), content: mergeContent(base.content, local.content, remote.content, `${kind}/${fileName}`, tombs, conflicts) });
    else if (!rc || json(local) === json(remote)) result.push({ ...clone(local), content: mergeContent(base.content, local.content, remote.content, `${kind}/${fileName}`, tombs, conflicts) });
    else {
      const content = mergeContent(base.content, local.content, remote.content, `${kind}/${fileName}`, tombs, conflicts);
      const metadataConflict = json({ ...local, content: undefined }) !== json({ ...base, content: undefined }) && json({ ...remote, content: undefined }) !== json({ ...base, content: undefined }) && json({ ...local, content: undefined }) !== json({ ...remote, content: undefined });
      if (metadataConflict) { result.push(clone(remote)); result.push({ ...clone(local), fileName: conflictFileName(fileName, 'local') }); conflicts.push({ type:'item_conflict',collection:kind,key:fileName,message:'Irreconcilable plan/cycle metadata; remote primary and local variant retained.',local,remote }); }
      else result.push({ ...clone(remote), content });
    }
  }
  return result;
}
export function mergeStudyBackups(base: unknown, local: unknown, remote: unknown, priorTombstones: StudyTombstone[] = []): StudyMergeResult {
  validate(base, 'base'); validate(local, 'local'); validate(remote, 'remote');
  const tombstones = clone(priorTombstones).sort((a,b) => `${a.collection}/${a.key}`.localeCompare(`${b.collection}/${b.key}`));
  const conflicts: StudyMergeConflict[] = [];
  const payload: StudyBackupPayload = { plans: mergeItems('plans', base, local, remote, tombstones, conflicts), clientData: clone(remote.clientData) };
  const cycles = mergeItems('cycles', base, local, remote, tombstones, conflicts);
  if (base.cycles !== undefined || local.cycles !== undefined || remote.cycles !== undefined) payload.cycles = cycles;
  const keys = new Set([...Object.keys(base.clientData), ...Object.keys(local.clientData), ...Object.keys(remote.clientData)]);
  for (const k of keys) {
    if (k === 'version') continue;
    const b=base.clientData[k], l=local.clientData[k], r=remote.clientData[k];
    if (json(l) === json(r)) { if (own(local.clientData,k)) payload.clientData[k]=clone(l); else delete payload.clientData[k]; }
    else if (json(l) === json(b)) { if (own(remote.clientData,k)) payload.clientData[k]=clone(r); else delete payload.clientData[k]; }
    else if (json(r) === json(b)) { if (own(local.clientData,k)) payload.clientData[k]=clone(l); else delete payload.clientData[k]; }
    else conflicts.push({ type:'client_data_conflict',collection:'clientData',key:k,message:'Both sides changed clientData; remote value kept and both values recorded.',local:clone(l),remote:clone(r) });
  }
  const unique = new Map(tombstones.map(t=>[`${t.collection}\u0000${t.key}`,t]));
  return { payload, tombstones:[...unique.values()].sort((a,b)=>`${a.collection}/${a.key}`.localeCompare(`${b.collection}/${b.key}`)), conflicts:sortStable(conflicts) };
}
export const mergeStudyBackupsV3 = mergeStudyBackups;
