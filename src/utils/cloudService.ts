import type {
  AncestorRecord,
  ExportedSaveBundle,
  GameState,
  SaveSlotMeta,
} from '../types/game';
import {
  SCHEMA_VERSION,
  loadAchievements,
  loadPermanentAncestors,
  migrateState,
  saveAchievements,
  savePermanentAncestors,
  stripUndoSnapshot,
} from './storage';
import { getOAuthRedirectUrl, getSupabase, isSupabaseConfigured } from './supabaseClient';

export interface UserProfile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  is_admin: boolean;
  last_seen_at: string;
  created_at: string;
  updated_at: string;
}

export interface CloudSaveSummary {
  fullName: string;
  familyName: string;
  generation: number;
  age: number;
  eraName: string;
  silver: number;
  qiRealm: number;
  officeTitle: string;
  phase: GameState['phase'];
  netWorth: number;
}

export interface CloudSaveRow {
  id: string;
  user_id: string;
  slot: number;
  schema_version: number;
  summary: CloudSaveSummary;
  client_updated_at: string;
  updated_at: string;
}

export type GameLogEventType =
  | 'life_start'
  | 'death'
  | 'age_milestone'
  | 'save_sync'
  | 'save_load'
  | 'cloud_conflict'
  | 'auth_login'
  | 'client_error'
  | 'leaderboard_submit';

export interface GameLogRow {
  id: number;
  user_id: string | null;
  event_type: GameLogEventType;
  meta: Record<string, unknown>;
  created_at: string;
}

export interface LeaderboardEntry {
  id: string;
  user_id: string;
  ancestor_id: string;
  player_display_name: string;
  full_name: string;
  family_name: string;
  epitaph_title: string;
  office_title: string;
  generation: number;
  age_at_death: number;
  qi_realm: number;
  final_wealth: number;
  score: number;
  cause_of_death: string;
  created_at: string;
}

export type LeaderboardSort = 'score' | 'wealth' | 'generation';

export interface AdminOverviewStats {
  totalPlayers: number;
  totalSaves: number;
  totalLogs: number;
  errorsLast24h: number;
  totalLeaderboard: number;
}

export interface AdminSaveRow extends CloudSaveRow {
  player_display_name?: string;
}

export type ConflictResolution = 'same' | 'local_newer' | 'cloud_newer' | 'diverged';

export function slotIdToNumber(slotId: string): number {
  const match = /(\d+)/.exec(slotId);
  const num = match ? Number(match[1]) : 1;
  return Math.min(5, Math.max(1, Number.isFinite(num) ? num : 1));
}

export function slotNumberToId(slot: number): string {
  const clamped = Math.min(5, Math.max(1, Math.round(slot)));
  return `slot${clamped}`;
}

export function computeNetWorth(state: GameState): number {
  const businessValue = (state.businesses ?? []).reduce((sum, b) => sum + (b.capital ?? 0), 0);
  const propertyValue = (state.properties ?? []).reduce((sum, p) => sum + (p.value ?? 0), 0);
  const bank = state.bankSavings ?? 0;
  return Math.max(0, Math.round((state.silver ?? 0) + bank + businessValue + propertyValue));
}

export function buildCloudSummary(state: GameState): CloudSaveSummary {
  return {
    fullName: state.character.fullName,
    familyName: state.familyName,
    generation: state.generation,
    age: state.character.age,
    eraName: `${state.dynasty.name} ปีที่ ${state.dynasty.reignYear}`,
    silver: Math.round(state.silver ?? 0),
    qiRealm: state.jianghu?.qiRealm ?? 0,
    officeTitle: state.court?.officeTitle ?? 'ราษฎร',
    phase: state.phase,
    netWorth: computeNetWorth(state),
  };
}

/**
 * Pure conflict detector comparing a local slot metadata and a cloud save row.
 */
export function detectCloudConflict(
  local: SaveSlotMeta | undefined,
  cloud: CloudSaveRow | undefined,
): ConflictResolution {
  if (!local || local.empty || !cloud) return 'same';
  const localTime = Date.parse(local.updatedAt || '');
  const cloudTime = Date.parse(cloud.client_updated_at || cloud.updated_at || '');
  const sameChar =
    local.fullName === cloud.summary?.fullName &&
    local.generation === cloud.summary?.generation &&
    local.age === cloud.summary?.age;

  if (sameChar && Number.isFinite(localTime) && Number.isFinite(cloudTime) && Math.abs(localTime - cloudTime) < 5000) {
    return 'same';
  }
  if (local.fullName !== cloud.summary?.fullName || local.generation !== cloud.summary?.generation) {
    return 'diverged';
  }
  if (Number.isFinite(localTime) && Number.isFinite(cloudTime)) {
    if (localTime > cloudTime) return 'local_newer';
    if (cloudTime > localTime) return 'cloud_newer';
  }
  if (local.age > (cloud.summary?.age ?? 0)) return 'local_newer';
  if ((cloud.summary?.age ?? 0) > local.age) return 'cloud_newer';
  return 'same';
}

export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่าระบบออนไลน์ (กรุณาระบุค่า Supabase)' };
  }
  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: getOAuthRedirectUrl(),
        queryParams: {
          prompt: 'select_account',
        },
      },
    });
    if (error) {
      return { ok: false, error: `ไม่สามารถเริ่มล็อกอิน Google ได้: ${error.message}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการเชื่อมต่อ Google',
    };
  }
}

export async function signOutAccount(): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: true };
  try {
    // Use local scope so signing out on one device does not revoke other devices
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'ไม่สามารถออกจากระบบได้',
    };
  }
}

export async function fetchOwnProfile(userId: string): Promise<UserProfile | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_admin, last_seen_at, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle();

  if (error || !data) return null;
  return data as UserProfile;
}

export async function ensureAndTouchProfile(
  userId: string,
  fallbackName?: string,
  fallbackAvatar?: string | null,
): Promise<UserProfile | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const existing = await fetchOwnProfile(userId);
  const nowIso = new Date().toISOString();
  if (existing) {
    await supabase.from('profiles').update({ last_seen_at: nowIso }).eq('id', userId);
    return { ...existing, last_seen_at: nowIso };
  }
  const safeName = (fallbackName?.trim() || 'จอมยุทธ์นิรนาม').slice(0, 60);
  const safeAvatar = fallbackAvatar && fallbackAvatar.length <= 500 ? fallbackAvatar : null;
  const { data, error } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      display_name: safeName,
      avatar_url: safeAvatar,
      is_admin: false,
      last_seen_at: nowIso,
    })
    .select('id, display_name, avatar_url, is_admin, last_seen_at, created_at, updated_at')
    .single();
  if (error || !data) return null;
  return data as UserProfile;
}

export async function updateDisplayName(
  userId: string,
  nextName: string,
): Promise<{ ok: boolean; profile?: UserProfile; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const cleaned = nextName.trim().slice(0, 60);
  if (cleaned.length < 1) {
    return { ok: false, error: 'กรุณากรอกชื่ออย่างน้อย 1 ตัวอักษร' };
  }
  const { data, error } = await supabase
    .from('profiles')
    .update({ display_name: cleaned })
    .eq('id', userId)
    .select('id, display_name, avatar_url, is_admin, last_seen_at, created_at, updated_at')
    .single();
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'บันทึกชื่อไม่สำเร็จ' };
  }
  return { ok: true, profile: data as UserProfile };
}

export async function listCloudSaves(userId: string): Promise<CloudSaveRow[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('game_saves')
    .select('id, user_id, slot, schema_version, summary, client_updated_at, updated_at')
    .eq('user_id', userId)
    .order('slot', { ascending: true });
  if (error || !data) return [];
  return data as CloudSaveRow[];
}

export async function uploadSaveToSlot(
  userId: string,
  slotId: string,
  state: GameState,
): Promise<{ ok: boolean; row?: CloudSaveRow; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };

  const slot = slotIdToNumber(slotId);
  const safeState = stripUndoSnapshot({ ...state, slotId: slotNumberToId(slot), logs: state.logs.slice(-220) });
  const nowIso = new Date().toISOString();
  const bundle: ExportedSaveBundle = {
    app: 'tianming-chronicle',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowIso,
    state: safeState,
    achievements: Array.from(new Set([...loadAchievements(), ...(safeState.unlockedAchievements ?? [])])),
    ancestors: loadPermanentAncestors(),
  };

  const { data, error } = await supabase
    .from('game_saves')
    .upsert(
      {
        user_id: userId,
        slot,
        schema_version: SCHEMA_VERSION,
        summary: buildCloudSummary(safeState),
        payload: bundle,
        client_updated_at: nowIso,
      },
      { onConflict: 'user_id,slot' },
    )
    .select('id, user_id, slot, schema_version, summary, client_updated_at, updated_at')
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'อัปโหลดเซฟไม่สำเร็จ' };
  }

  void logGameEvent(userId, 'save_sync', {
    slot,
    fullName: safeState.character.fullName,
    age: safeState.character.age,
    generation: safeState.generation,
  });

  return { ok: true, row: data as CloudSaveRow };
}

export async function downloadSaveFromSlot(
  userId: string,
  slotId: string,
): Promise<{ ok: boolean; state?: GameState; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const slot = slotIdToNumber(slotId);

  const { data, error } = await supabase
    .from('game_saves')
    .select('payload')
    .eq('user_id', userId)
    .eq('slot', slot)
    .maybeSingle();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'ไม่พบเซฟบนคลาวด์ในช่องนี้' };
  }

  const rawPayload = data.payload as Partial<ExportedSaveBundle & GameState>;
  const candidate =
    rawPayload?.app === 'tianming-chronicle' && rawPayload.state
      ? rawPayload.state
      : (rawPayload as GameState);

  if (!candidate || !candidate.character || !candidate.dynasty) {
    return { ok: false, error: 'โครงสร้างข้อมูลเซฟบนคลาวด์ไม่ถูกต้อง' };
  }

  if (Array.isArray(rawPayload?.achievements) && rawPayload.achievements.length > 0) {
    const mergedAch = Array.from(new Set([...loadAchievements(), ...rawPayload.achievements]));
    saveAchievements(mergedAch);
  }
  if (Array.isArray(rawPayload?.ancestors) && rawPayload.ancestors.length > 0) {
    const map = new Map<string, AncestorRecord>();
    for (const r of [...loadPermanentAncestors(), ...rawPayload.ancestors]) {
      if (r && r.id) map.set(r.id, r);
    }
    savePermanentAncestors(Array.from(map.values()));
  }

  const migrated = migrateState(candidate);
  void logGameEvent(userId, 'save_load', {
    slot,
    fullName: migrated.character.fullName,
    age: migrated.character.age,
    generation: migrated.generation,
  });

  return { ok: true, state: migrated };
}

export async function deleteCloudSave(
  userId: string,
  slotId: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const slot = slotIdToNumber(slotId);
  const { error } = await supabase
    .from('game_saves')
    .delete()
    .eq('user_id', userId)
    .eq('slot', slot);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

/**
 * Union-merge local & cloud permanent achievements and ancestors (never lose progress).
 */
export async function syncUserMeta(
  userId: string,
  localAchievements: string[],
  localAncestors: AncestorRecord[],
): Promise<{ ok: boolean; achievements: string[]; ancestors: AncestorRecord[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return {
      ok: false,
      achievements: localAchievements,
      ancestors: localAncestors,
      error: 'ยังไม่เชื่อมต่อระบบออนไลน์',
    };
  }

  const { data } = await supabase
    .from('user_meta')
    .select('achievements, ancestors')
    .eq('user_id', userId)
    .maybeSingle();

  const cloudAch = Array.isArray(data?.achievements)
    ? (data.achievements as unknown[]).filter((x): x is string => typeof x === 'string')
    : [];
  const cloudAnc = Array.isArray(data?.ancestors)
    ? (data.ancestors as AncestorRecord[])
    : [];

  const mergedAch = Array.from(new Set([...localAchievements, ...cloudAch]));
  const ancMap = new Map<string, AncestorRecord>();
  for (const r of [...cloudAnc, ...localAncestors]) {
    if (r && r.id) ancMap.set(r.id, r);
  }
  const mergedAnc = Array.from(ancMap.values()).slice(-100);

  saveAchievements(mergedAch);
  savePermanentAncestors(mergedAnc);

  const { error } = await supabase.from('user_meta').upsert(
    {
      user_id: userId,
      achievements: mergedAch,
      ancestors: mergedAnc,
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    return { ok: false, achievements: mergedAch, ancestors: mergedAnc, error: error.message };
  }
  return { ok: true, achievements: mergedAch, ancestors: mergedAnc };
}

let lastErrorLogAt = 0;

export async function logGameEvent(
  userId: string | null | undefined,
  eventType: GameLogEventType,
  meta: Record<string, unknown> = {},
): Promise<void> {
  if (!isSupabaseConfigured || !userId) return;
  if (eventType === 'client_error') {
    const now = Date.now();
    if (now - lastErrorLogAt < 10_000) return;
    lastErrorLogAt = now;
  }
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    await supabase.from('game_logs').insert({
      user_id: userId,
      event_type: eventType,
      meta,
    });
  } catch {
    // Telemetry must never interrupt gameplay
  }
}

export async function fetchLeaderboard(
  sort: LeaderboardSort = 'score',
  limit = 30,
): Promise<{ ok: boolean; entries: LeaderboardEntry[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, entries: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  }
  const safeLimit = Math.min(100, Math.max(1, limit));
  let query = supabase
    .from('leaderboard_entries')
    .select(
      'id, user_id, ancestor_id, player_display_name, full_name, family_name, epitaph_title, office_title, generation, age_at_death, qi_realm, final_wealth, score, cause_of_death, created_at',
    );

  if (sort === 'wealth') {
    query = query.order('final_wealth', { ascending: false }).order('created_at', { ascending: true });
  } else if (sort === 'generation') {
    query = query.order('generation', { ascending: false }).order('score', { ascending: false });
  } else {
    query = query.order('score', { ascending: false }).order('created_at', { ascending: true });
  }

  const { data, error } = await query.limit(safeLimit);
  if (error || !data) {
    return { ok: false, entries: [], error: error?.message ?? 'โหลดกระดานผู้นำไม่สำเร็จ' };
  }
  return { ok: true, entries: data as LeaderboardEntry[] };
}

export async function submitAncestorToLeaderboard(
  userId: string,
  playerDisplayName: string,
  record: AncestorRecord,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };

  const safeScore = Math.min(10_000_000, Math.max(0, Math.round(record.score || 0)));
  const safeWealth = Math.max(0, Math.round(record.finalWealth || 0));
  const safeAge = Math.min(200, Math.max(0, Math.round(record.ageAtDeath || 0)));
  const safeGen = Math.min(1000, Math.max(1, Math.round(record.generation || 1)));
  const safeQi = Math.min(5, Math.max(0, Math.round(record.qiRealm || 0)));

  const { error } = await supabase.from('leaderboard_entries').upsert(
    {
      user_id: userId,
      ancestor_id: record.id.slice(0, 120),
      player_display_name: (playerDisplayName.trim() || 'จอมยุทธ์นิรนาม').slice(0, 60),
      full_name: (record.fullName || 'นิรนาม').slice(0, 60),
      family_name: (record.familyName || '').slice(0, 40),
      epitaph_title: (record.epitaphTitle || '').slice(0, 80),
      office_title: (record.officeTitle || '').slice(0, 80),
      generation: safeGen,
      age_at_death: safeAge,
      qi_realm: safeQi,
      final_wealth: safeWealth,
      score: safeScore,
      cause_of_death: (record.causeOfDeath || '').slice(0, 120),
    },
    { onConflict: 'user_id,ancestor_id' },
  );

  if (error) return { ok: false, error: error.message };

  void logGameEvent(userId, 'leaderboard_submit', {
    ancestorId: record.id,
    fullName: record.fullName,
    score: safeScore,
    generation: safeGen,
  });
  return { ok: true };
}

export async function deleteLeaderboardEntry(entryId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { error } = await supabase.from('leaderboard_entries').delete().eq('id', entryId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Admin Dashboard Queries (strictly protected server-side by private.is_admin() RLS)
// ---------------------------------------------------------------------------
export async function fetchAdminOverview(): Promise<{
  ok: boolean;
  stats?: AdminOverviewStats;
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [playersRes, savesRes, logsRes, errLogsRes, lbRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('game_saves').select('id', { count: 'exact', head: true }),
    supabase.from('game_logs').select('id', { count: 'exact', head: true }),
    supabase
      .from('game_logs')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'client_error')
      .gte('created_at', sinceIso),
    supabase.from('leaderboard_entries').select('id', { count: 'exact', head: true }),
  ]);

  const firstErr =
    playersRes.error || savesRes.error || logsRes.error || errLogsRes.error || lbRes.error;
  if (firstErr) {
    return { ok: false, error: firstErr.message };
  }

  return {
    ok: true,
    stats: {
      totalPlayers: playersRes.count ?? 0,
      totalSaves: savesRes.count ?? 0,
      totalLogs: logsRes.count ?? 0,
      errorsLast24h: errLogsRes.count ?? 0,
      totalLeaderboard: lbRes.count ?? 0,
    },
  };
}

export async function fetchAdminPlayers(limit = 50): Promise<{
  ok: boolean;
  players: UserProfile[];
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, players: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('profiles')
    .select('id, display_name, avatar_url, is_admin, last_seen_at, created_at, updated_at')
    .order('last_seen_at', { ascending: false })
    .limit(limit);
  if (error || !data) return { ok: false, players: [], error: error?.message };
  return { ok: true, players: data as UserProfile[] };
}

export async function fetchAdminSaves(limit = 50): Promise<{
  ok: boolean;
  saves: AdminSaveRow[];
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, saves: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('game_saves')
    .select('id, user_id, slot, schema_version, summary, client_updated_at, updated_at')
    .order('updated_at', { ascending: false })
    .limit(limit);
  if (error || !data) return { ok: false, saves: [], error: error?.message };
  return { ok: true, saves: data as AdminSaveRow[] };
}

export async function fetchAdminSavePayload(saveId: string): Promise<{
  ok: boolean;
  payload?: unknown;
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('game_saves')
    .select('payload')
    .eq('id', saveId)
    .maybeSingle();
  if (error || !data) return { ok: false, error: error?.message ?? 'ไม่พบข้อมูลเซฟ' };
  return { ok: true, payload: data.payload };
}

export async function deleteAdminSave(saveId: string): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { error } = await supabase.from('game_saves').delete().eq('id', saveId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function fetchAdminLogs(
  eventType?: GameLogEventType | 'all',
  limit = 80,
): Promise<{ ok: boolean; logs: GameLogRow[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, logs: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  let query = supabase
    .from('game_logs')
    .select('id, user_id, event_type, meta, created_at')
    .order('created_at', { ascending: false });
  if (eventType && eventType !== 'all') {
    query = query.eq('event_type', eventType);
  }
  const { data, error } = await query.limit(limit);
  if (error || !data) return { ok: false, logs: [], error: error?.message };
  return { ok: true, logs: data as GameLogRow[] };
}

export async function deleteOldAdminLogs(days = 30): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const cutoffIso = new Date(Date.now() - Math.max(1, days) * 24 * 60 * 60 * 1000).toISOString();
  const { error } = await supabase.from('game_logs').delete().lt('created_at', cutoffIso);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
