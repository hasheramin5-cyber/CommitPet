import { describe, expect, it } from 'vitest';
import { fetchContributionCalendar, GitHubApiError } from '../src/api/github.js';

describe('fetchContributionCalendar', () => {
  it('parses GraphQL response into sorted ContributionCalendar', async () => {
    const mockFetch: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          data: {
            user: {
              contributionsCollection: {
                contributionCalendar: {
                  totalContributions: 5,
                  weeks: [
                    {
                      contributionDays: [
                        { date: '2026-06-14', contributionCount: 2 },
                        { date: '2026-06-15', contributionCount: 3 },
                      ],
                    },
                  ],
                },
              },
            },
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      );

    const cal = await fetchContributionCalendar({
      username: 'octocat',
      token: 'fake-token',
      now: new Date('2026-06-15T12:00:00Z'),
      fetchImpl: mockFetch,
    });

    expect(cal.totalContributions).toBe(5);
    expect(cal.days).toEqual([
      { date: '2026-06-14', contributionCount: 2 },
      { date: '2026-06-15', contributionCount: 3 },
    ]);
  });

  it('throws clear GitHubApiError on 401 and 403 rate limits', async () => {
    const unauthorizedFetch: typeof fetch = async () =>
      new Response('Unauthorized', { status: 401 });

    await expect(
      fetchContributionCalendar({
        username: 'octocat',
        token: 'bad-token',
        fetchImpl: unauthorizedFetch,
      }),
    ).rejects.toMatchObject({ name: 'GitHubApiError', code: 'UNAUTHORIZED' });

    const rateLimitFetch: typeof fetch = async () =>
      new Response('Forbidden', {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1700000000' },
      });

    await expect(
      fetchContributionCalendar({
        username: 'octocat',
        token: 'tok',
        fetchImpl: rateLimitFetch,
      }),
    ).rejects.toBeInstanceOf(GitHubApiError);
  });

  it('throws USER_NOT_FOUND when user is null', async () => {
    const nullUserFetch: typeof fetch = async () =>
      new Response(JSON.stringify({ data: { user: null } }), { status: 200 });

    await expect(
      fetchContributionCalendar({
        username: 'ghost-user',
        token: 'tok',
        fetchImpl: nullUserFetch,
      }),
    ).rejects.toMatchObject({ code: 'USER_NOT_FOUND' });
  });
});
