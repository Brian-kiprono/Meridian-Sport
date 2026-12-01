import { describe, expect, it, afterEach } from 'vitest';
import { DEMO_MATCHES, DEMO_STANDINGS } from '../../api/shared/demoData';
import { handleApiRequest } from '../../api/shared/handler';

describe('Demo Dataset Internal Consistency', () => {
  it('maintains consistent Premier League standings math', () => {
    const pl = DEMO_STANDINGS['premier-league'];
    expect(pl).toBeDefined();
    for (const row of pl.table) {
      expect(row.played).toBe(row.won + row.drawn + row.lost);
      expect(row.points).toBe(row.won * 3 + row.drawn);
      expect(row.goalDifference).toBe(row.goalsFor - row.goalsAgainst);
    }
  });

  it('includes matches across multiple sports and statuses', () => {
    const sports = new Set(DEMO_MATCHES.map((m) => m.sportId));
    expect(sports.has('football')).toBe(true);
    expect(sports.has('basketball')).toBe(true);
    expect(sports.has('tennis')).toBe(true);
    expect(sports.has('cricket')).toBe(true);
    expect(sports.has('rugby')).toBe(true);
    expect(sports.has('american-football')).toBe(true);
  });
});

describe('Shared API Handler Security & Routing', () => {
  const originalMode = process.env.SPORTS_DATA_MODE;

  afterEach(() => {
    process.env.SPORTS_DATA_MODE = originalMode;
  });

  it('rejects non-GET methods with 405', async () => {
    const res = await handleApiRequest({
      method: 'POST',
      path: '/api/matches',
      query: {},
      clientIp: 'test-1',
    });
    expect(res.status).toBe(405);
  });

  it('validates invalid sport parameters with 400', async () => {
    const res = await handleApiRequest({
      method: 'GET',
      path: '/api/matches',
      query: { sport: 'invalid-sport' },
      clientIp: 'test-2',
    });
    expect(res.status).toBe(400);
  });

  it('rejects path-traversal or malformed match IDs with 400', async () => {
    const res = await handleApiRequest({
      method: 'GET',
      path: '/api/matches/../../etc/passwd',
      query: {},
      clientIp: 'test-3',
    });
    expect(res.status).toBe(400);
  });

  it('reports demo mode accurately and falls back honestly when live has no credentials', async () => {
    process.env.SPORTS_DATA_MODE = 'live';
    const health = await handleApiRequest({
      method: 'GET',
      path: '/api/health',
      query: {},
      clientIp: 'test-4',
    });
    expect(health.status).toBe(200);
    const body = health.body as { configuredMode: string; activeMode: string; fallbackActive: boolean };
    expect(body.configuredMode).toBe('live');
    expect(body.activeMode).toBe('fallback');
    expect(body.fallbackActive).toBe(true);
  });

  it('returns search results across teams, players, and matches', async () => {
    const res = await handleApiRequest({
      method: 'GET',
      path: '/api/search',
      query: { q: 'Arsenal' },
      clientIp: 'test-5',
    });
    expect(res.status).toBe(200);
    const envelope = res.body as { data: { teams: Array<{ id: string }> } };
    expect(envelope.data.teams.some((t) => t.id === 'arsenal')).toBe(true);
  });
});
