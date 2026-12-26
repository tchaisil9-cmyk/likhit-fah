import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createNewGame } from '../engine';
import {
  buildBugDiagnostics,
  clearClientErrors,
  getRecentClientErrors,
  recordClientError,
} from '../utils/errorBuffer';
import {
  deleteAdminBugReport,
  fetchAdminBugReports,
  formatBugReportMarkdown,
  listOwnBugReports,
  submitBugReport,
  updateAdminBugReport,
  type BugReportRow,
} from '../utils/cloudService';
import * as supabaseClient from '../utils/supabaseClient';

describe('errorBuffer & Bug Diagnostics', () => {
  beforeEach(() => {
    clearClientErrors();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('caps recorded client errors at 10 in chronological order and truncates long text', () => {
    for (let i = 1; i <= 14; i += 1) {
      recordClientError({
        kind: i % 2 === 0 ? 'unhandledrejection' : 'error',
        message: `ERR_${i}_${'x'.repeat(350)}`,
        source: `https://example.com/${'a'.repeat(160)}.js`,
        line: i,
        stack: 's'.repeat(700),
      });
    }
    const list = getRecentClientErrors(20);
    expect(list.length).toBe(10);
    expect(list[0].message.startsWith('ERR_5_')).toBe(true);
    expect(list[9].message.startsWith('ERR_14_')).toBe(true);
    expect(list[9].message.length).toBeLessThanOrEqual(300);
    expect((list[9].source ?? '').length).toBeLessThanOrEqual(140);
    expect((list[9].stack ?? '').length).toBeLessThanOrEqual(420);
  });

  it('builds a safe diagnostics snapshot capped at 8 logs and 5 errors', () => {
    const state = createNewGame({ surname: 'หลี่', givenName: 'หมิง', gender: 'male' });
    // Push 12 extra logs to verify cap of 8
    for (let i = 0; i < 12; i += 1) {
      state.logs.push({
        id: `log-${i}`,
        year: 1,
        age: i,
        kind: 'event',
        title: `เหตุการณ์ที่ ${i}`,
        text: `รายละเอียดยาว ${i} ${'ก'.repeat(200)}`,
        tone: 'neutral',
      });
    }
    for (let i = 0; i < 7; i += 1) {
      recordClientError({ kind: 'error', message: `boom-${i}` });
    }

    const snap = buildBugDiagnostics({
      appVersion: 'v1.8',
      screen: 'game',
      theme: 'ink',
      reducedMotion: false,
      isGhostMode: false,
      gameState: state,
    });

    expect(snap.appVersion).toBe('v1.8');
    expect(snap.screen).toBe('game');
    expect(snap.theme).toBe('ink');
    expect(snap.saveSummary?.fullName).toBe(state.character.fullName);
    expect(snap.saveSummary?.generation).toBe(1);
    expect(snap.recentLogs.length).toBe(8);
    expect(snap.recentLogs[7].title).toBe('เหตุการณ์ที่ 11');
    expect(snap.recentLogs[7].text.length).toBeLessThanOrEqual(140);
    expect(snap.recentClientErrors.length).toBe(5);
    expect(snap.recentClientErrors[4].message).toBe('boom-6');
  });

  it('handles null gameState gracefully (e.g. TitleScreen report)', () => {
    const snap = buildBugDiagnostics({
      appVersion: 'v1.8',
      screen: 'title',
      theme: 'xuan',
      reducedMotion: true,
      isGhostMode: true,
      gameState: null,
    });
    expect(snap.saveSummary).toBeNull();
    expect(snap.recentLogs).toEqual([]);
    expect(snap.isGhostMode).toBe(true);
  });
});

describe('bug_reports cloud service APIs', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const sampleReport: BugReportRow = {
    id: 'rep-001',
    user_id: 'user-123',
    reporter_name: 'จอมยุทธ์ทดสอบ',
    category: 'ui_visual',
    severity: 'high',
    title: 'ปุ่มกดซ้อนกันในจอมือถือ',
    description: 'หน้าความสัมพันธ์ปุ่มเลื่อนทับขอบล่าง',
    steps_to_reproduce: '1. เปิดหน้าความสัมพันธ์\n2. เลื่อนลงล่างสุด',
    status: 'open',
    admin_note: 'กำลังตรวจสอบ',
    app_version: 'v1.8',
    diagnostics: { appVersion: 'v1.8', screen: 'game', viewport: '390x844' },
    resolved_by: null,
    resolved_at: null,
    created_at: '2026-12-26T10:00:00Z',
    updated_at: '2026-12-26T10:00:00Z',
  };

  it('formats a clean Thai Markdown export with diagnostics JSON fence', () => {
    const md = formatBugReportMarkdown(sampleReport, 'ผู้เล่นเอ');
    expect(md).toContain('## รายงานบัค: ปุ่มกดซ้อนกันในจอมือถือ');
    expect(md).toContain('รอตรวจสอบ');
    expect(md).toContain('รุนแรง');
    expect(md).toContain('หน้าจอ / UI / แสดงผล');
    expect(md).toContain('ผู้เล่นเอ (user-123)');
    expect(md).toContain('### ขั้นตอนที่ทำให้เกิดบัค');
    expect(md).toContain('### หมายเหตุผู้ดูแล');
    expect(md).toContain('```json');
    expect(md).toContain('"viewport": "390x844"');
  });

  it('validates short title and description before hitting network', async () => {
    vi.spyOn(supabaseClient, 'getSupabase').mockReturnValue(null);

    const shortTitle = await submitBugReport('u1', 'Tester', {
      category: 'other',
      severity: 'low',
      title: 'ก',
      description: 'รายละเอียดพอสมควร',
      appVersion: 'v1.8',
    });
    expect(shortTitle.ok).toBe(false);
    expect(shortTitle.error).toContain('2 ตัวอักษร');

    const shortDesc = await submitBugReport('u1', 'Tester', {
      category: 'other',
      severity: 'low',
      title: 'บัคหน้าจอ',
      description: 'สั้น',
      appVersion: 'v1.8',
    });
    expect(shortDesc.ok).toBe(false);
    expect(shortDesc.error).toContain('5 ตัวอักษร');
  });

  it('returns graceful Thai offline errors when Supabase is unavailable', async () => {
    vi.spyOn(supabaseClient, 'getSupabase').mockReturnValue(null);

    const sub = await submitBugReport('u1', 'Tester', {
      category: 'gameplay_logic',
      severity: 'medium',
      title: 'กดแม่สื่อไม่ขึ้น',
      description: 'กดปุ่มแม่สื่อแล้วไม่มีหน้าต่างเด้งขึ้นมา',
      appVersion: 'v1.8',
    });
    expect(sub.ok).toBe(false);
    expect(sub.error).toContain('ยังไม่เชื่อมต่อระบบออนไลน์');

    const own = await listOwnBugReports('u1');
    expect(own.ok).toBe(false);
    expect(own.reports).toEqual([]);

    const adminList = await fetchAdminBugReports('open');
    expect(adminList.ok).toBe(false);
    expect(adminList.reports).toEqual([]);

    const upd = await updateAdminBugReport('adm', 'Admin', sampleReport, {
      status: 'resolved',
      adminNote: 'แก้แล้ว',
    });
    expect(upd.ok).toBe(false);

    const del = await deleteAdminBugReport('adm', 'Admin', sampleReport);
    expect(del.ok).toBe(false);
  });
});
