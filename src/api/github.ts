import { ContributionCalendar, ContributionDay } from '../types.js';

const GITHUB_GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const CONTRIBUTION_QUERY = `
query CommitPetContributions($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    contributionsCollection(from: $from, to: $to) {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}
`;

interface GraphQLResponse {
  data?: {
    user?: {
      contributionsCollection?: {
        contributionCalendar?: {
          totalContributions: number;
          weeks: Array<{
            contributionDays: Array<{
              date: string;
              contributionCount: number;
            }>;
          }>;
        };
      };
    } | null;
  };
  errors?: Array<{ message: string; type?: string }>;
}

export class GitHubApiError extends Error {
  public readonly status?: number;
  public readonly code: string;

  constructor(message: string, code: string, status?: number) {
    super(message);
    this.name = 'GitHubApiError';
    this.code = code;
    this.status = status;
  }
}

export interface FetchCalendarOptions {
  username: string;
  token: string;
  now?: Date;
  fetchImpl?: typeof fetch;
}

/**
 * Fetches the last 365 days of GitHub contribution calendar data for a user.
 * Uses GitHub GraphQL API `contributionsCollection.contributionCalendar`.
 */
export async function fetchContributionCalendar(
  options: FetchCalendarOptions,
): Promise<ContributionCalendar> {
  const { username, token, now = new Date(), fetchImpl = fetch } = options;

  if (!username.trim()) {
    throw new GitHubApiError('GitHub username must not be empty.', 'INVALID_USERNAME');
  }
  if (!token.trim()) {
    throw new GitHubApiError(
      'GitHub token is required to query the GraphQL API.',
      'MISSING_TOKEN',
    );
  }

  const toDate = new Date(now.getTime());
  const fromDate = new Date(now.getTime());
  fromDate.setUTCDate(fromDate.getUTCDate() - 365);

  let response: Response;
  try {
    response = await fetchImpl(GITHUB_GRAPHQL_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        'User-Agent': 'CommitPet-GitHub-Action/1.0',
      },
      body: JSON.stringify({
        query: CONTRIBUTION_QUERY,
        variables: {
          login: username,
          from: fromDate.toISOString(),
          to: toDate.toISOString(),
        },
      }),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new GitHubApiError(
      `Network error while contacting GitHub GraphQL API: ${msg}`,
      'NETWORK_ERROR',
    );
  }

  if (response.status === 401) {
    throw new GitHubApiError(
      'GitHub API authentication failed (401 Unauthorized). Check that github_token is valid.',
      'UNAUTHORIZED',
      401,
    );
  }

  if (response.status === 403 || response.status === 429) {
    const remaining = response.headers.get('x-ratelimit-remaining');
    const reset = response.headers.get('x-ratelimit-reset');
    const resetInfo = reset ? ` Rate limit resets at epoch ${reset}.` : '';
    throw new GitHubApiError(
      `GitHub API rate limit or permission error (${response.status}, remaining=${remaining ?? 'unknown'}).${resetInfo}`,
      'RATE_LIMITED',
      response.status,
    );
  }

  if (!response.ok) {
    throw new GitHubApiError(
      `GitHub GraphQL API returned HTTP ${response.status} ${response.statusText}.`,
      'HTTP_ERROR',
      response.status,
    );
  }

  let payload: GraphQLResponse;
  try {
    payload = (await response.json()) as GraphQLResponse;
  } catch {
    throw new GitHubApiError(
      'Failed to parse JSON response from GitHub GraphQL API.',
      'INVALID_JSON',
    );
  }

  if (payload.errors && payload.errors.length > 0) {
    const first = payload.errors[0];
    if (first.type === 'NOT_FOUND') {
      throw new GitHubApiError(
        `GitHub user "${username}" was not found.`,
        'USER_NOT_FOUND',
      );
    }
    throw new GitHubApiError(
      `GitHub GraphQL error: ${payload.errors.map((e) => e.message).join('; ')}`,
      'GRAPHQL_ERROR',
    );
  }

  const calendar = payload.data?.user?.contributionsCollection?.contributionCalendar;
  if (!calendar) {
    throw new GitHubApiError(
      `GitHub user "${username}" not found or contribution calendar unavailable.`,
      'USER_NOT_FOUND',
    );
  }

  const days: ContributionDay[] = [];
  for (const week of calendar.weeks) {
    for (const day of week.contributionDays) {
      days.push({
        date: day.date,
        contributionCount: Math.max(0, day.contributionCount),
      });
    }
  }

  // Sort chronologically by ISO date ascending
  days.sort((a, b) => a.date.localeCompare(b.date));

  return {
    totalContributions: calendar.totalContributions,
    days,
  };
}
