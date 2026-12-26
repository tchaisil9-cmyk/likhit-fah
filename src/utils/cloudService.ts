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
import { enforceAssetCaps } from '../engine/actions';
import { getOAuthRedirectUrl, getSupabase, isSupabaseConfigured } from './supabaseClient';

export const CLOUD_SAVE_MAX_BYTES = 1_048_576; // 1 MB (matches Supabase chk_game_saves_payload_size)
export const CLOUD_SAVE_SOFT_BYTES = 920_000; // Margin for Postgres jsonb::text formatting overhead

export type CloudUploadErrorCode = 'offline' | 'payload_too_large' | 'constraint' | 'network';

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
  admin_edited_at?: string | null;
}

export type CloudSaveBackupReason =
  | 'overwrite_char'
  | 'manual_overwrite'
  | 'delete'
  | 'restore_swap';

export interface CloudSaveBackupRow {
  id: string;
  user_id: string;
  slot: number;
  reason: CloudSaveBackupReason;
  schema_version: number;
  summary: CloudSaveSummary;
  backed_up_at: string;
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
  | 'leaderboard_submit'
  | 'bug_report';

export type BugReportCategory =
  | 'ui_visual'
  | 'gameplay_logic'
  | 'save_cloud'
  | 'romance_clan'
  | 'minigame'
  | 'audio_perf'
  | 'other';

export type BugReportSeverity = 'low' | 'medium' | 'high' | 'critical';

export type BugReportStatus = 'open' | 'in_progress' | 'resolved' | 'wontfix';

export interface BugReportRow {
  id: string;
  user_id: string | null;
  reporter_name: string;
  category: BugReportCategory;
  severity: BugReportSeverity;
  title: string;
  description: string;
  steps_to_reproduce: string;
  status: BugReportStatus;
  admin_note: string;
  resolved_by: string | null;
  resolved_at: string | null;
  app_version: string;
  diagnostics: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export const BUG_CATEGORY_LABELS: Record<BugReportCategory, string> = {
  ui_visual: 'หน้าจอ / UI / แสดงผล',
  gameplay_logic: 'ระบบเกม / เหตุการณ์ / ตัวเลข',
  save_cloud: 'เซฟ / คลาวด์ / ล็อกอิน',
  romance_clan: 'ความรัก / แม่สื่อ / ผังตระกูล',
  minigame: 'มินิเกม',
  audio_perf: 'เสียง / เพลง / อาการกระตุก',
  other: 'อื่นๆ / ข้อเสนอแนะ',
};

export const BUG_SEVERITY_LABELS: Record<BugReportSeverity, string> = {
  low: 'เล็กน้อย',
  medium: 'ปานกลาง',
  high: 'รุนแรง',
  critical: 'เล่นต่อไม่ได้',
};

export const BUG_STATUS_LABELS: Record<BugReportStatus, string> = {
  open: 'รอตรวจสอบ',
  in_progress: 'กำลังแก้ไข',
  resolved: 'แก้ไขแล้ว',
  wontfix: 'ไม่เข้าข่ายบัค',
};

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
  is_hidden?: boolean;
  created_at: string;
}

export interface AdminMessageRow {
  id: string;
  recipient_id: string | null;
  sender_id: string | null;
  title: string;
  body: string;
  tone: 'gold' | 'good' | 'neutral' | 'bad' | 'danger';
  gift_silver: number;
  gift_health: number;
  gift_mind: number;
  created_at: string;
}

export interface AdminAuditLogRow {
  id: number;
  admin_id: string | null;
  admin_name: string;
  action: string;
  target_user_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
}

export interface AdminAnalyticsData {
  activeLast24h: number;
  activeLast7d: number;
  totalDeathsLogged: number;
  avgDeathAge: number;
  topDeathCauses: Array<{ cause: string; count: number }>;
  totalLifeStarts: number;
  qiDistribution: Array<{ realm: number; count: number }>;
}

export type LeaderboardSort = 'score' | 'wealth' | 'generation';

export interface AdminOverviewStats {
  totalPlayers: number;
  totalSaves: number;
  totalLogs: number;
  errorsLast24h: number;
  totalLeaderboard: number;
  openBugReports: number;
  totalBackups: number;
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

const CLOUD_SYNC_TS_PREFIX = 'tm_cloud_sync_at_';

export function getLocalCloudSyncAt(slotId: string): string | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage.getItem(`${CLOUD_SYNC_TS_PREFIX}${slotId}`) : null;
  } catch {
    return null;
  }
}

export function setLocalCloudSyncAt(slotId: string, updatedAtIso: string): void {
  try {
    if (typeof window !== 'undefined' && updatedAtIso) {
      window.localStorage.setItem(`${CLOUD_SYNC_TS_PREFIX}${slotId}`, updatedAtIso);
    }
  } catch {
    // ignore storage restrictions
  }
}

export async function fetchCloudSaveMeta(
  userId: string,
  slotId: string,
): Promise<CloudSaveRow | null> {
  const supabase = getSupabase();
  if (!supabase) return null;
  const slot = slotIdToNumber(slotId);
  const { data, error } = await supabase
    .from('game_saves')
    .select('id, user_id, slot, schema_version, summary, client_updated_at, updated_at')
    .eq('user_id', userId)
    .eq('slot', slot)
    .maybeSingle();
  if (error || !data) return null;
  return data as CloudSaveRow;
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

/**
 * Direct Google Sign-In using an ID token returned by Google Identity Services (GIS).
 * Avoids redirecting users through the `*.supabase.co` callback URL.
 */
export async function signInWithGoogleIdToken(
  idToken: string,
  rawNonce: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, error: 'ยังไม่ได้ตั้งค่าระบบออนไลน์ (กรุณาระบุค่า Supabase)' };
  }
  const cleanToken = idToken.trim();
  const cleanNonce = rawNonce.trim();
  if (!cleanToken || !cleanNonce) {
    return { ok: false, error: 'ข้อมูลยืนยันตัวตนจาก Google ไม่ครบถ้วน กรุณาลองใหม่' };
  }
  try {
    const { error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: cleanToken,
      nonce: cleanNonce,
    });
    if (error) {
      return { ok: false, error: `ไม่สามารถยืนยันตัวตน Google ได้: ${error.message}` };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'เกิดข้อผิดพลาดในการยืนยันตัวตน Google',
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
  const cleaned = nextName.trim().slice(0, 40);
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

function measureUtf8Bytes(text: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(text).length;
  }
  return unescape(encodeURIComponent(text)).length;
}

/**
 * Strip transient undo stacks, enforce asset caps on legacy saves, deduplicate ancestors,
 * and cap logs/toasts without mutating the active in-memory game state.
 */
export function compactCloudSaveState(state: GameState, slot: number, maxLogs = 220): GameState {
  const capped = enforceAssetCaps(
    stripUndoSnapshot({
      ...state,
      slotId: slotNumberToId(slot),
      pendingAchievementToasts: [],
      logs: Array.isArray(state.logs) ? state.logs.slice(-maxLogs) : [],
    }),
  ).state;

  const ancMap = new Map<string, AncestorRecord>();
  for (const r of Array.isArray(capped.ancestors) ? capped.ancestors : []) {
    if (r && r.id) ancMap.set(r.id, r);
  }
  const uniqueAncestors = Array.from(ancMap.values()).slice(-100);
  const uniqueAchievements = Array.from(
    new Set((Array.isArray(capped.unlockedAchievements) ? capped.unlockedAchievements : []).filter((x) => typeof x === 'string')),
  );

  return {
    ...capped,
    ancestors: uniqueAncestors,
    unlockedAchievements: uniqueAchievements,
  };
}

/**
 * Build a deduplicated cloud save bundle (top-level ancestors/achievements stay empty because
 * they are already preserved in `bundle.state` and synced separately via `user_meta`).
 * Automatically applies gentler log trimming if payload approaches the 1 MB DB limit.
 */
export function buildCloudSaveBundle(
  state: GameState,
  slot: number,
  nowIso = new Date().toISOString(),
): {
  bundle: ExportedSaveBundle;
  safeState: GameState;
  bytes: number;
  trimmedLogs: boolean;
} {
  let safeState = compactCloudSaveState(state, slot, 220);
  let trimmedLogs = false;

  const makeBundle = (s: GameState): ExportedSaveBundle => ({
    app: 'tianming-chronicle',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowIso,
    state: s,
    achievements: [],
    ancestors: [],
  });

  let bundle = makeBundle(safeState);
  let bytes = measureUtf8Bytes(JSON.stringify(bundle));

  if (bytes > CLOUD_SAVE_SOFT_BYTES && safeState.logs.length > 100) {
    safeState = compactCloudSaveState(state, slot, 100);
    bundle = makeBundle(safeState);
    bytes = measureUtf8Bytes(JSON.stringify(bundle));
    trimmedLogs = true;
  }

  if (bytes > CLOUD_SAVE_SOFT_BYTES && safeState.logs.length > 40) {
    safeState = compactCloudSaveState(state, slot, 40);
    bundle = makeBundle(safeState);
    bytes = measureUtf8Bytes(JSON.stringify(bundle));
    trimmedLogs = true;
  }

  return { bundle, safeState, bytes, trimmedLogs };
}

function classifyUploadError(error: { code?: string; message?: string } | null | undefined): {
  errorCode: CloudUploadErrorCode;
  message: string;
} {
  const code = error?.code ?? '';
  const rawMsg = error?.message ?? '';
  const lower = rawMsg.toLowerCase();
  if (lower.includes('chk_game_saves_payload_size') || lower.includes('payload too large')) {
    return {
      errorCode: 'payload_too_large',
      message: 'ไฟล์เซฟใหญ่เกินขีดจำกัดคลาวด์ (1 MB)',
    };
  }
  if (code === '23514' || code === '42501') {
    return {
      errorCode: 'constraint',
      message: `เซฟไม่ผ่านเงื่อนไขเซิร์ฟเวอร์: ${rawMsg || code}`,
    };
  }
  return {
    errorCode: 'network',
    message: rawMsg || 'อัปโหลดเซฟไม่สำเร็จ',
  };
}

export async function uploadSaveToSlot(
  userId: string,
  slotId: string,
  state: GameState,
): Promise<{
  ok: boolean;
  row?: CloudSaveRow;
  error?: string;
  errorCode?: CloudUploadErrorCode;
  sizeBytes?: number;
  trimmedLogs?: boolean;
}> {
  const supabase = getSupabase();
  if (!supabase) {
    return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์', errorCode: 'offline' };
  }

  const slot = slotIdToNumber(slotId);
  const nowIso = new Date().toISOString();
  const { bundle, safeState, bytes, trimmedLogs } = buildCloudSaveBundle(state, slot, nowIso);

  if (bytes > CLOUD_SAVE_MAX_BYTES) {
    const sizeKb = Math.ceil(bytes / 1024);
    return {
      ok: false,
      errorCode: 'payload_too_large',
      sizeBytes: bytes,
      error: `ไฟล์เซฟใหญ่เกินขีดจำกัดคลาวด์ (${sizeKb} KB / 1,024 KB)`,
    };
  }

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
    const classified = classifyUploadError(error);
    return {
      ok: false,
      error: classified.message,
      errorCode: classified.errorCode,
      sizeBytes: bytes,
    };
  }

  void logGameEvent(userId, 'save_sync', {
    slot,
    fullName: safeState.character.fullName,
    age: safeState.character.age,
    generation: safeState.generation,
    sizeKb: Math.round((bytes / 1024) * 10) / 10,
  });

  return { ok: true, row: data as CloudSaveRow, sizeBytes: bytes, trimmedLogs };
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
 * List server-recorded backup snapshots for the signed-in player (no payload fetched for speed).
 */
export async function listCloudBackups(userId: string): Promise<CloudSaveBackupRow[]> {
  const supabase = getSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('game_save_backups')
    .select('id, user_id, slot, reason, schema_version, summary, backed_up_at')
    .eq('user_id', userId)
    .order('backed_up_at', { ascending: false })
    .limit(5);
  if (error || !data) return [];
  return data as CloudSaveBackupRow[];
}

export async function fetchAdminBackups(
  limit = 60,
): Promise<{ ok: boolean; backups: CloudSaveBackupRow[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, backups: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('game_save_backups')
    .select('id, user_id, slot, reason, schema_version, summary, backed_up_at')
    .order('backed_up_at', { ascending: false })
    .limit(limit);
  if (error) return { ok: false, backups: [], error: error.message };
  return { ok: true, backups: (data ?? []) as CloudSaveBackupRow[] };
}

export async function fetchAdminBackupsByUser(
  userId: string,
): Promise<{ ok: boolean; backups: CloudSaveBackupRow[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, backups: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('game_save_backups')
    .select('id, user_id, slot, reason, schema_version, summary, backed_up_at')
    .eq('user_id', userId)
    .order('backed_up_at', { ascending: false })
    .limit(10);
  if (error) return { ok: false, backups: [], error: error.message };
  return { ok: true, backups: (data ?? []) as CloudSaveBackupRow[] };
}

/**
 * Restore a server-recorded backup snapshot via atomic SECURITY DEFINER RPC.
 * Players can never pass or edit raw JSON — preventing cheating.
 */
export async function restoreCloudBackup(
  backupId: string,
  targetSlot?: number,
): Promise<{ ok: boolean; slot?: number; userId?: string; summary?: CloudSaveSummary; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase.rpc('restore_game_save_backup', {
    p_backup_id: backupId,
    p_target_slot: targetSlot ?? null,
  });
  if (error) {
    return { ok: false, error: error.message || 'กู้คืนข้อมูลสำรองไม่สำเร็จ' };
  }
  const row = (data ?? {}) as { ok?: boolean; slot?: number; user_id?: string; summary?: CloudSaveSummary };
  return {
    ok: Boolean(row.ok ?? true),
    slot: row.slot,
    userId: row.user_id,
    summary: row.summary,
  };
}

export async function adminDeleteCloudBackup(
  backupId: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { error } = await supabase.from('game_save_backups').delete().eq('id', backupId);
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}

export async function clearOwnCloudBackups(
  maxSlot?: number,
): Promise<{ ok: boolean; deletedCount?: number; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase.rpc('clear_own_game_save_backups', {
    p_max_slot: maxSlot ?? null,
  });
  if (error) return { ok: false, error: error.message || 'ล้างประวัติสำรองไม่สำเร็จ' };
  return { ok: true, deletedCount: Number(data ?? 0) };
}

export function formatBackupReasonTh(reason: CloudSaveBackupReason): string {
  switch (reason) {
    case 'delete':
      return 'ถูกลบ';
    case 'overwrite_char':
      return 'ถูกทับด้วยตัวใหม่';
    case 'manual_overwrite':
      return 'ถูกบันทึกทับ';
    case 'restore_swap':
      return 'สลับตอนกู้คืน';
    default:
      return 'สำรองอัตโนมัติ';
  }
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
      'id, user_id, ancestor_id, player_display_name, full_name, family_name, epitaph_title, office_title, generation, age_at_death, qi_realm, final_wealth, score, cause_of_death, is_hidden, created_at',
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

  const safeScore = Math.min(50_000, Math.max(0, Math.round(record.score || 0)));
  const safeWealth = Math.min(100_000_000_000, Math.max(0, Math.round(record.finalWealth || 0)));
  const safeAge = Math.min(180, Math.max(1, Math.round(record.ageAtDeath || 1)));
  const safeGen = Math.min(1000, Math.max(1, Math.round(record.generation || 1)));
  const safeQi = Math.min(5, Math.max(0, Math.round(record.qiRealm || 0)));

  const { error } = await supabase.from('leaderboard_entries').insert({
    user_id: userId,
    ancestor_id: record.id.slice(0, 120),
    player_display_name: (playerDisplayName.trim() || 'จอมยุทธ์นิรนาม').slice(0, 40),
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
  });

  if (error && error.code !== '23505') return { ok: false, error: error.message };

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

  const [playersRes, savesRes, logsRes, errLogsRes, lbRes, bugsRes, backupsRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }),
    supabase.from('game_saves').select('id', { count: 'exact', head: true }),
    supabase.from('game_logs').select('id', { count: 'exact', head: true }),
    supabase
      .from('game_logs')
      .select('id', { count: 'exact', head: true })
      .eq('event_type', 'client_error')
      .gte('created_at', sinceIso),
    supabase.from('leaderboard_entries').select('id', { count: 'exact', head: true }),
    supabase
      .from('bug_reports')
      .select('id', { count: 'exact', head: true })
      .in('status', ['open', 'in_progress']),
    supabase.from('game_save_backups').select('id', { count: 'exact', head: true }),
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
      openBugReports: bugsRes.error ? 0 : (bugsRes.count ?? 0),
      totalBackups: backupsRes.error ? 0 : (backupsRes.count ?? 0),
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
  userId?: string | null,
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
  if (userId) {
    query = query.eq('user_id', userId);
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

// ---------------------------------------------------------------------------
// Admin v2: Audit Logs, Save Editing, Direct Log Injection, GM Mail & Analytics
// ---------------------------------------------------------------------------
export async function logAdminAudit(
  adminId: string,
  adminName: string,
  action: string,
  targetUserId: string | null,
  details: Record<string, unknown> = {},
): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;
  try {
    await supabase.from('admin_audit_logs').insert({
      admin_id: adminId,
      admin_name: (adminName.trim() || 'Admin').slice(0, 60),
      action: action.slice(0, 60),
      target_user_id: targetUserId,
      details,
    });
  } catch {
    // Audit helper must not crash admin actions
  }
}

export async function fetchAdminAuditLogs(limit = 100): Promise<{
  ok: boolean;
  logs: AdminAuditLogRow[];
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, logs: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('admin_audit_logs')
    .select('id, admin_id, admin_name, action, target_user_id, details, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return { ok: false, logs: [], error: error?.message };
  return { ok: true, logs: data as AdminAuditLogRow[] };
}

export async function fetchAdminSavesByUser(userId: string): Promise<{
  ok: boolean;
  saves: AdminSaveRow[];
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, saves: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('game_saves')
    .select('id, user_id, slot, schema_version, summary, client_updated_at, updated_at')
    .eq('user_id', userId)
    .order('slot', { ascending: true });
  if (error || !data) return { ok: false, saves: [], error: error?.message };
  return { ok: true, saves: data as AdminSaveRow[] };
}

export async function updateAdminSavePayload(
  adminId: string,
  adminName: string,
  saveRow: AdminSaveRow,
  nextPayload: ExportedSaveBundle | GameState,
  actionLabel: string,
  auditDetails: Record<string, unknown> = {},
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };

  const candidateState: GameState | undefined =
    (nextPayload as ExportedSaveBundle)?.app === 'tianming-chronicle' &&
    (nextPayload as ExportedSaveBundle).state
      ? (nextPayload as ExportedSaveBundle).state
      : (nextPayload as GameState);

  if (!candidateState || !candidateState.character || !candidateState.dynasty) {
    return { ok: false, error: 'โครงสร้างเซฟไม่ถูกต้อง (ต้องมี character และ dynasty)' };
  }

  const nowIso = new Date().toISOString();
  const nextSummary = buildCloudSummary(candidateState);
  const { error } = await supabase
    .from('game_saves')
    .update({
      payload: nextPayload,
      summary: nextSummary,
      client_updated_at: nowIso,
      admin_edited_at: nowIso,
    })
    .eq('id', saveRow.id);

  if (error) return { ok: false, error: error.message };

  await logAdminAudit(adminId, adminName, actionLabel, saveRow.user_id, {
    saveId: saveRow.id,
    slot: saveRow.slot,
    fullName: nextSummary.fullName,
    ...auditDetails,
  });
  return { ok: true };
}

export async function toggleLeaderboardHidden(
  adminId: string,
  adminName: string,
  entryId: string,
  targetUserId: string,
  nextHidden: boolean,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { error } = await supabase
    .from('leaderboard_entries')
    .update({ is_hidden: nextHidden })
    .eq('id', entryId);
  if (error) return { ok: false, error: error.message };

  await logAdminAudit(
    adminId,
    adminName,
    nextHidden ? 'leaderboard_hide' : 'leaderboard_unhide',
    targetUserId,
    { entryId, is_hidden: nextHidden },
  );
  return { ok: true };
}

export async function sendAdminMessage(
  adminId: string,
  adminName: string,
  input: {
    recipientId: string | null;
    title: string;
    body: string;
    tone: AdminMessageRow['tone'];
    giftSilver?: number;
    giftHealth?: number;
    giftMind?: number;
  },
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };

  const title = input.title.trim().slice(0, 80);
  const body = input.body.trim().slice(0, 600);
  if (!title || !body) {
    return { ok: false, error: 'กรุณากรอกทั้งหัวข้อและข้อความ' };
  }
  const giftSilver = Math.min(100_000_000, Math.max(0, Math.round(input.giftSilver ?? 0)));
  const giftHealth = Math.min(100, Math.max(0, Math.round(input.giftHealth ?? 0)));
  const giftMind = Math.min(100, Math.max(0, Math.round(input.giftMind ?? 0)));

  const { error } = await supabase.from('admin_messages').insert({
    recipient_id: input.recipientId,
    sender_id: adminId,
    title,
    body,
    tone: input.tone,
    gift_silver: giftSilver,
    gift_health: giftHealth,
    gift_mind: giftMind,
  });
  if (error) return { ok: false, error: error.message };

  await logAdminAudit(adminId, adminName, 'send_message', input.recipientId, {
    broadcast: input.recipientId === null,
    title,
    giftSilver,
    giftHealth,
    giftMind,
  });
  return { ok: true };
}

export async function fetchAdminMessages(limit = 60): Promise<{
  ok: boolean;
  messages: AdminMessageRow[];
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, messages: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('admin_messages')
    .select('id, recipient_id, sender_id, title, body, tone, gift_silver, gift_health, gift_mind, created_at')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return { ok: false, messages: [], error: error?.message };
  return { ok: true, messages: data as AdminMessageRow[] };
}

export async function deleteAdminMessage(
  adminId: string,
  adminName: string,
  messageId: string,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { error } = await supabase.from('admin_messages').delete().eq('id', messageId);
  if (error) return { ok: false, error: error.message };
  await logAdminAudit(adminId, adminName, 'delete_message', null, { messageId });
  return { ok: true };
}

/**
 * Fetches unclaimed admin messages targeted to this player (or broadcast),
 * immediately records receipts to guarantee each gift is delivered once.
 */
export async function claimPendingAdminMessages(userId: string): Promise<AdminMessageRow[]> {
  const supabase = getSupabase();
  if (!supabase || !userId) return [];

  const [msgRes, recRes] = await Promise.all([
    supabase
      .from('admin_messages')
      .select('id, recipient_id, sender_id, title, body, tone, gift_silver, gift_health, gift_mind, created_at')
      .or(`recipient_id.is.null,recipient_id.eq.${userId}`)
      .order('created_at', { ascending: true })
      .limit(20),
    supabase.from('admin_message_receipts').select('message_id').eq('user_id', userId),
  ]);

  if (msgRes.error || !msgRes.data || msgRes.data.length === 0) return [];
  const claimedSet = new Set<string>(
    (recRes.data ?? []).map((r: { message_id: string }) => r.message_id),
  );
  const pending = (msgRes.data as AdminMessageRow[]).filter((m) => !claimedSet.has(m.id));
  if (pending.length === 0) return [];

  // Record receipts first to prevent duplicate gifts across reloads/tabs
  const inserts = pending.map((m) => ({ message_id: m.id, user_id: userId }));
  const { error } = await supabase
    .from('admin_message_receipts')
    .upsert(inserts, { onConflict: 'message_id,user_id' });
  if (error) return [];
  return pending;
}

/**
 * Claim a single newly arrived Realtime admin message (prevents double-claiming across tabs).
 */
export async function claimSingleAdminMessage(
  userId: string,
  message: AdminMessageRow,
): Promise<boolean> {
  const supabase = getSupabase();
  if (!supabase || !userId || !message?.id) return false;
  if (message.recipient_id && message.recipient_id !== userId) return false;
  const { data: existing } = await supabase
    .from('admin_message_receipts')
    .select('message_id')
    .eq('user_id', userId)
    .eq('message_id', message.id)
    .maybeSingle();
  if (existing) return false;
  const { error } = await supabase
    .from('admin_message_receipts')
    .insert({ message_id: message.id, user_id: userId });
  return !error;
}

/**
 * Subscribe to live Realtime updates for the signed-in player:
 * - Instant admin messages/gifts into Life Journal
 * - Instant admin save edits pushed directly to the active slot (never echoes own uploads!)
 */
export function subscribeToRealtimeUpdates(
  userId: string,
  handlers: {
    onAdminMessage: (msg: AdminMessageRow) => void;
    onAdminSaveEdit: (slot: number, updatedAt: string, adminEditedAt: string) => void;
    onNewBugReport?: (report: BugReportRow) => void;
  },
): () => void {
  const supabase = getSupabase();
  if (!supabase || !userId) return () => undefined;

  let channel = supabase
    .channel(`tm-live-${userId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'admin_messages' },
      (payload) => {
        const msg = payload.new as AdminMessageRow | undefined;
        if (!msg || !msg.id) return;
        if (msg.recipient_id && msg.recipient_id !== userId) return;
        handlers.onAdminMessage(msg);
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'game_saves',
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        const nextRow = payload.new as Partial<CloudSaveRow> | undefined;
        const prevRow = payload.old as Partial<CloudSaveRow> | undefined;
        if (!nextRow || !nextRow.slot || !nextRow.admin_edited_at) return;
        // Only apply when admin_edited_at actually changed (prevents echoing player's own saves!)
        if (prevRow?.admin_edited_at && prevRow.admin_edited_at === nextRow.admin_edited_at) return;
        handlers.onAdminSaveEdit(
          nextRow.slot,
          nextRow.updated_at || nextRow.admin_edited_at,
          nextRow.admin_edited_at,
        );
      },
    );

  if (handlers.onNewBugReport) {
    const bugCb = handlers.onNewBugReport;
    channel = channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'bug_reports' },
      (payload) => {
        const row = payload.new as BugReportRow | undefined;
        if (!row || !row.id) return;
        bugCb(row);
      },
    );
  }

  channel.subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}

// ---------------------------------------------------------------------------
// Player Bug Reports & Admin v3 Triage APIs
// ---------------------------------------------------------------------------
export async function submitBugReport(
  userId: string,
  reporterName: string,
  input: {
    category: BugReportCategory;
    severity: BugReportSeverity;
    title: string;
    description: string;
    stepsToReproduce?: string;
    appVersion: string;
    diagnostics?: Record<string, unknown>;
  },
): Promise<{ ok: boolean; report?: BugReportRow; error?: string }> {
  const title = input.title.trim().slice(0, 120);
  const description = input.description.trim().slice(0, 2000);
  const steps = (input.stepsToReproduce ?? '').trim().slice(0, 1000);
  if (title.length < 2) {
    return { ok: false, error: 'กรุณากรอกหัวข้อปัญหาอย่างน้อย 2 ตัวอักษร' };
  }
  if (description.length < 5) {
    return { ok: false, error: 'กรุณาอธิบายรายละเอียดอย่างน้อย 5 ตัวอักษร' };
  }
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };

  const safeDiagnostics = input.diagnostics ?? {};
  let diagToStore: Record<string, unknown> = safeDiagnostics;
  try {
    if (JSON.stringify(safeDiagnostics).length > 15000) {
      diagToStore = { truncated: true, appVersion: input.appVersion };
    }
  } catch {
    diagToStore = { appVersion: input.appVersion };
  }

  const { data, error } = await supabase
    .from('bug_reports')
    .insert({
      user_id: userId,
      reporter_name: (reporterName.trim() || 'ผู้เล่น').slice(0, 60),
      category: input.category,
      severity: input.severity,
      title,
      description,
      steps_to_reproduce: steps,
      status: 'open',
      admin_note: '',
      app_version: input.appVersion.slice(0, 24),
      diagnostics: diagToStore,
    })
    .select('*')
    .single();

  if (error || !data) {
    return { ok: false, error: error?.message ?? 'ส่งรายงานบัคไม่สำเร็จ' };
  }

  const created = data as BugReportRow;
  void logGameEvent(userId, 'bug_report', {
    reportId: created.id,
    category: created.category,
    severity: created.severity,
    title: created.title.slice(0, 80),
    appVersion: created.app_version,
  });

  return { ok: true, report: created };
}

export async function listOwnBugReports(
  userId: string,
  limit = 15,
): Promise<{ ok: boolean; reports: BugReportRow[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reports: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { data, error } = await supabase
    .from('bug_reports')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error || !data) return { ok: false, reports: [], error: error?.message };
  return { ok: true, reports: data as BugReportRow[] };
}

export async function fetchAdminBugReports(
  statusFilter: BugReportStatus | 'all' = 'all',
  limit = 80,
): Promise<{ ok: boolean; reports: BugReportRow[]; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, reports: [], error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  let query = supabase
    .from('bug_reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (statusFilter !== 'all') {
    query = query.eq('status', statusFilter);
  }
  const { data, error } = await query.limit(limit);
  if (error || !data) return { ok: false, reports: [], error: error?.message };
  return { ok: true, reports: data as BugReportRow[] };
}

export async function fetchOpenBugReportCount(): Promise<number> {
  const supabase = getSupabase();
  if (!supabase) return 0;
  const { count, error } = await supabase
    .from('bug_reports')
    .select('id', { count: 'exact', head: true })
    .in('status', ['open', 'in_progress']);
  if (error) return 0;
  return count ?? 0;
}

export async function updateAdminBugReport(
  adminId: string,
  adminName: string,
  report: BugReportRow,
  patch: { status: BugReportStatus; adminNote: string },
): Promise<{ ok: boolean; report?: BugReportRow; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const isClosing = patch.status === 'resolved' || patch.status === 'wontfix';
  const cleanedNote = patch.adminNote.trim().slice(0, 1000);
  const { data, error } = await supabase
    .from('bug_reports')
    .update({
      status: patch.status,
      admin_note: cleanedNote,
      resolved_by: isClosing ? adminId : null,
      resolved_at: isClosing ? new Date().toISOString() : null,
    })
    .eq('id', report.id)
    .select('*')
    .single();
  if (error || !data) {
    return { ok: false, error: error?.message ?? 'อัปเดตสถานะบัคไม่สำเร็จ' };
  }
  await logAdminAudit(adminId, adminName, 'update_bug_report', report.user_id, {
    reportId: report.id,
    title: report.title.slice(0, 80),
    fromStatus: report.status,
    toStatus: patch.status,
    hasNote: cleanedNote.length > 0,
  });
  return { ok: true, report: data as BugReportRow };
}

export async function deleteAdminBugReport(
  adminId: string,
  adminName: string,
  report: BugReportRow,
): Promise<{ ok: boolean; error?: string }> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };
  const { error } = await supabase.from('bug_reports').delete().eq('id', report.id);
  if (error) return { ok: false, error: error.message };
  await logAdminAudit(adminId, adminName, 'delete_bug_report', report.user_id, {
    reportId: report.id,
    title: report.title.slice(0, 80),
  });
  return { ok: true };
}

export function formatBugReportMarkdown(report: BugReportRow, reporterLabel?: string): string {
  const lines = [
    `## รายงานบัค: ${report.title}`,
    `- รหัส: ${report.id}`,
    `- สถานะ: ${BUG_STATUS_LABELS[report.status] ?? report.status} | ความรุนแรง: ${BUG_SEVERITY_LABELS[report.severity] ?? report.severity}`,
    `- หมวดหมู่: ${BUG_CATEGORY_LABELS[report.category] ?? report.category} | เวอร์ชัน: ${report.app_version}`,
    `- ผู้แจ้ง: ${reporterLabel || report.reporter_name}${report.user_id ? ` (${report.user_id})` : ''}`,
    `- เวลาแจ้ง: ${report.created_at}`,
    '',
    '### รายละเอียด',
    report.description,
  ];
  if (report.steps_to_reproduce) {
    lines.push('', '### ขั้นตอนที่ทำให้เกิดบัค', report.steps_to_reproduce);
  }
  if (report.admin_note) {
    lines.push('', '### หมายเหตุผู้ดูแล', report.admin_note);
  }
  if (report.diagnostics && Object.keys(report.diagnostics).length > 0) {
    lines.push('', '### ข้อมูลวินิจฉัย (Diagnostics)', '```json', JSON.stringify(report.diagnostics, null, 2), '```');
  }
  return lines.join('\n');
}

export async function fetchAdminAnalytics(): Promise<{
  ok: boolean;
  data?: AdminAnalyticsData;
  error?: string;
}> {
  const supabase = getSupabase();
  if (!supabase) return { ok: false, error: 'ยังไม่เชื่อมต่อระบบออนไลน์' };

  const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const since7d = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [act24Res, act7Res, startsRes, deathsRes, savesRes] = await Promise.all([
    supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('last_seen_at', since24h),
    supabase.from('profiles').select('id', { count: 'exact', head: true }).gte('last_seen_at', since7d),
    supabase.from('game_logs').select('id', { count: 'exact', head: true }).eq('event_type', 'life_start'),
    supabase
      .from('game_logs')
      .select('meta')
      .eq('event_type', 'death')
      .order('created_at', { ascending: false })
      .limit(200),
    supabase.from('game_saves').select('summary').limit(300),
  ]);

  const firstErr = act24Res.error || act7Res.error || startsRes.error || deathsRes.error || savesRes.error;
  if (firstErr) return { ok: false, error: firstErr.message };

  const deathRows = (deathsRes.data ?? []) as Array<{ meta: { age?: number; cause?: string } }>;
  let ageSum = 0;
  let ageCount = 0;
  const causeMap = new Map<string, number>();
  for (const row of deathRows) {
    const a = Number(row.meta?.age);
    if (Number.isFinite(a) && a >= 0) {
      ageSum += a;
      ageCount += 1;
    }
    const cause = String(row.meta?.cause ?? '').trim() || 'ไม่ระบุสาเหตุ';
    causeMap.set(cause, (causeMap.get(cause) ?? 0) + 1);
  }
  const topDeathCauses = Array.from(causeMap.entries())
    .map(([cause, count]) => ({ cause, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const qiCounts = new Map<number, number>();
  for (let r = 0; r <= 5; r += 1) qiCounts.set(r, 0);
  for (const s of (savesRes.data ?? []) as Array<{ summary?: { qiRealm?: number } }>) {
    const realm = Math.min(5, Math.max(0, Math.round(Number(s.summary?.qiRealm ?? 0))));
    qiCounts.set(realm, (qiCounts.get(realm) ?? 0) + 1);
  }

  return {
    ok: true,
    data: {
      activeLast24h: act24Res.count ?? 0,
      activeLast7d: act7Res.count ?? 0,
      totalDeathsLogged: deathRows.length,
      avgDeathAge: ageCount > 0 ? Math.round((ageSum / ageCount) * 10) / 10 : 0,
      topDeathCauses,
      totalLifeStarts: startsRes.count ?? 0,
      qiDistribution: Array.from(qiCounts.entries()).map(([realm, count]) => ({ realm, count })),
    },
  };
}
