import type { GameState, ThemeMode } from '../types/game';
import { isImprisoned } from '../engine/helpers';

export interface CapturedClientError {
  kind: 'error' | 'unhandledrejection';
  message: string;
  source?: string;
  line?: number;
  col?: number;
  stack?: string;
  at: string;
}

export interface BugDiagnosticSaveSummary {
  slotId: string;
  fullName: string;
  familyName: string;
  generation: number;
  age: number;
  gender: GameState['character']['gender'];
  phase: GameState['phase'];
  regionId: GameState['character']['regionId'];
  eraName: string;
  silver: number;
  qiRealm: number;
  officeTitle: string;
  innerPalaceTitle: string;
  imprisoned: boolean;
  activeMinigameKind: string | null;
  activeEventId: string | null;
  npcsCount: number;
  childrenCount: number;
  businessesCount: number;
  propertiesCount: number;
}

export interface BugDiagnosticLogItem {
  year: number;
  age: number;
  kind: string;
  title: string;
  text: string;
  tone: string;
}

export interface BugDiagnosticsSnapshot {
  appVersion: string;
  capturedAt: string;
  screen: 'title' | 'create' | 'game';
  theme: ThemeMode;
  reducedMotion: boolean;
  isGhostMode: boolean;
  deviceType: 'mobile' | 'desktop';
  viewport: string;
  dpr: number;
  online: boolean;
  userAgent: string;
  saveSummary: BugDiagnosticSaveSummary | null;
  recentLogs: BugDiagnosticLogItem[];
  recentClientErrors: CapturedClientError[];
}

const MAX_ERROR_BUFFER = 10;
const errorRingBuffer: CapturedClientError[] = [];

export function recordClientError(
  entry: Omit<CapturedClientError, 'at'> & { at?: string },
): void {
  const safe: CapturedClientError = {
    kind: entry.kind,
    message: (entry.message || 'unknown error').slice(0, 300),
    source: entry.source ? entry.source.slice(0, 140) : undefined,
    line: typeof entry.line === 'number' && Number.isFinite(entry.line) ? entry.line : undefined,
    col: typeof entry.col === 'number' && Number.isFinite(entry.col) ? entry.col : undefined,
    stack: entry.stack ? entry.stack.slice(0, 420) : undefined,
    at: entry.at ?? new Date().toISOString(),
  };
  errorRingBuffer.push(safe);
  if (errorRingBuffer.length > MAX_ERROR_BUFFER) {
    errorRingBuffer.splice(0, errorRingBuffer.length - MAX_ERROR_BUFFER);
  }
}

export function getRecentClientErrors(limit = 5): CapturedClientError[] {
  const safeLimit = Math.max(0, Math.min(MAX_ERROR_BUFFER, Math.floor(limit)));
  if (safeLimit === 0) return [];
  return errorRingBuffer.slice(-safeLimit).map((item) => ({ ...item }));
}

export function clearClientErrors(): void {
  errorRingBuffer.length = 0;
}

export function buildBugDiagnostics(params: {
  appVersion: string;
  screen: 'title' | 'create' | 'game';
  theme: ThemeMode;
  reducedMotion: boolean;
  isGhostMode: boolean;
  gameState: GameState | null;
  recentErrors?: CapturedClientError[];
}): BugDiagnosticsSnapshot {
  const hasWindow = typeof window !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';
  const width = hasWindow ? window.innerWidth : 0;
  const height = hasWindow ? window.innerHeight : 0;
  const dpr = hasWindow && Number.isFinite(window.devicePixelRatio) ? Number(window.devicePixelRatio.toFixed(2)) : 1;
  const ua = hasNav && typeof navigator.userAgent === 'string' ? navigator.userAgent.slice(0, 220) : '';
  const online = hasNav && typeof navigator.onLine === 'boolean' ? navigator.onLine : true;

  const gs = params.gameState;
  const saveSummary: BugDiagnosticSaveSummary | null = gs
    ? {
        slotId: gs.slotId,
        fullName: gs.character.fullName,
        familyName: gs.familyName,
        generation: gs.generation,
        age: gs.character.age,
        gender: gs.character.gender,
        phase: gs.phase,
        regionId: gs.character.regionId,
        eraName: `${gs.dynasty.name} ปีที่ ${gs.dynasty.reignYear}`,
        silver: Math.round(gs.silver ?? 0),
        qiRealm: gs.jianghu?.qiRealm ?? 0,
        officeTitle: gs.court?.officeTitle ?? 'ราษฎรสามัญ',
        innerPalaceTitle: gs.court?.innerPalaceTitle ?? 'นอกวัง',
        imprisoned: isImprisoned(gs),
        activeMinigameKind: gs.activeMinigame?.kind ?? null,
        activeEventId: gs.activeEvent?.definition.id ?? null,
        npcsCount: gs.npcs.filter((n) => n.alive).length,
        childrenCount: gs.npcs.filter((n) => n.alive && n.relation === 'child').length,
        businessesCount: gs.businesses.length,
        propertiesCount: gs.properties.length,
      }
    : null;

  const recentLogs: BugDiagnosticLogItem[] = gs
    ? gs.logs.slice(-8).map((l) => ({
        year: l.year,
        age: l.age,
        kind: l.kind,
        title: (l.title || '').slice(0, 80),
        text: (l.text || '').slice(0, 140),
        tone: l.tone ?? 'neutral',
      }))
    : [];

  const recentClientErrors = (params.recentErrors ?? getRecentClientErrors(5)).slice(-5);

  return {
    appVersion: params.appVersion,
    capturedAt: new Date().toISOString(),
    screen: params.screen,
    theme: params.theme,
    reducedMotion: params.reducedMotion,
    isGhostMode: params.isGhostMode,
    deviceType: width >= 1024 ? 'desktop' : 'mobile',
    viewport: width > 0 ? `${width}x${height}` : 'unknown',
    dpr,
    online,
    userAgent: ua,
    saveSummary,
    recentLogs,
    recentClientErrors,
  };
}
