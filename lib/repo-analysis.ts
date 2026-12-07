export type RepoSignals = {
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string | null;
  stars: number;
  forks: number;
  openIssues: number;
  language: string | null;
  license: string | null;
  archived: boolean;
  createdAt: string;
  pushedAt: string;
  topics: string[];
};

export type ScorecardCheck = {
  name: string;
  score: number;
  reason: string;
};

export type RepoAnalysis = {
  repo: RepoSignals;
  scorecard: {
    score: number;
    date: string;
    checks: ScorecardCheck[];
  } | null;
  links: {
    repo: string;
    snyk: string;
    security: string;
  };
  fetchedAt: string;
};

type CacheEntry = {
  expiresAt: number;
  value: RepoAnalysis;
};

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const cache = new Map<string, CacheEntry>();

export function parseGitHubRepo(
  input: string,
): { owner: string; name: string } | null {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    return null;
  }

  if (url.hostname !== "github.com" && url.hostname !== "www.github.com") {
    return null;
  }

  const [owner, rawName] = url.pathname.split("/").filter(Boolean);
  if (!owner || !rawName) return null;

  const name = rawName.replace(/\.git$/, "");
  if (!/^[A-Za-z0-9_.-]+$/.test(owner)) return null;
  if (!/^[A-Za-z0-9_.-]+$/.test(name)) return null;

  return { owner, name };
}

type GitHubRepoResponse = {
  full_name?: string;
  html_url?: string;
  description?: string | null;
  stargazers_count?: number;
  forks_count?: number;
  open_issues_count?: number;
  language?: string | null;
  license?: { spdx_id?: string | null } | null;
  archived?: boolean;
  created_at?: string;
  pushed_at?: string;
  topics?: string[];
};

type ScorecardResponse = {
  date?: string;
  score?: number;
  checks?: Array<{
    name?: string;
    score?: number;
    reason?: string;
  }>;
};

export function getSnykTestUrl(repoUrl: string): string | null {
  const parsed = parseGitHubRepo(repoUrl);
  if (!parsed) return null;
  return `https://snyk.io/test/github/${parsed.owner}/${parsed.name}`;
}

export async function getRepoAnalysis(
  repoUrl: string,
): Promise<RepoAnalysis | null> {
  const parsed = parseGitHubRepo(repoUrl);
  if (!parsed) return null;

  const key = `${parsed.owner}/${parsed.name}`.toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "iapedia-repo-analysis",
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const [repoResponse, scorecardResponse] = await Promise.all([
    fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.name}`, {
      headers,
      cache: "no-store",
    }),
    fetch(
      `https://api.securityscorecards.dev/projects/github.com/${parsed.owner}/${parsed.name}`,
      {
        headers: { Accept: "application/json" },
        cache: "no-store",
      },
    ),
  ]);

  if (!repoResponse.ok) {
    if (repoResponse.status === 404 || repoResponse.status === 403) {
      return null;
    }
    throw new Error(`GitHub respondió ${repoResponse.status}`);
  }

  const repo = (await repoResponse.json()) as GitHubRepoResponse;

  let scorecard: RepoAnalysis["scorecard"] = null;
  if (scorecardResponse.ok) {
    const data = (await scorecardResponse.json()) as ScorecardResponse;
    if (typeof data.score === "number") {
      scorecard = {
        score: data.score,
        date: data.date ?? new Date().toISOString(),
        checks: (data.checks ?? [])
          .filter(
            (check) =>
              typeof check.score === "number" && check.score >= 0 && check.name,
          )
          .map((check) => ({
            name: check.name as string,
            score: check.score as number,
            reason: check.reason ?? "",
          })),
      };
    }
  }

  const htmlUrl = repo.html_url ?? `https://github.com/${parsed.owner}/${parsed.name}`;

  const value: RepoAnalysis = {
    repo: {
      owner: parsed.owner,
      name: parsed.name,
      fullName: repo.full_name ?? `${parsed.owner}/${parsed.name}`,
      htmlUrl,
      description: repo.description ?? null,
      stars: repo.stargazers_count ?? 0,
      forks: repo.forks_count ?? 0,
      openIssues: repo.open_issues_count ?? 0,
      language: repo.language ?? null,
      license: repo.license?.spdx_id ?? null,
      archived: Boolean(repo.archived),
      createdAt: repo.created_at ?? "",
      pushedAt: repo.pushed_at ?? "",
      topics: repo.topics ?? [],
    },
    scorecard,
    links: {
      repo: htmlUrl,
      snyk: `https://snyk.io/test/github/${parsed.owner}/${parsed.name}`,
      security: `${htmlUrl}/security`,
    },
    fetchedAt: new Date().toISOString(),
  };

  cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, value });
  return value;
}
