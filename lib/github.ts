const GITHUB_API_BASE_URL = 'https://api.github.com';
const GITHUB_API_VERSION = '2022-11-28';

const viewerLoginCache = new Map<string, string>();

type GitHubSearchIssueResponse = {
  total_count: number;
  items: Array<{
    id: number;
    title: string;
    html_url: string;
    repository_url: string;
    updated_at: string;
    labels: Array<{ id: number; name: string; color: string }>;
  }>;
};

type GitHubRepoResponse = Array<{
  id: number;
  name: string;
  full_name: string;
  html_url: string;
  private: boolean;
  pushed_at: string;
  updated_at: string;
  default_branch: string;
  owner: {
    login: string;
    avatar_url: string;
  };
}>;

type GitHubCommitResponse = Array<{
  sha: string;
  html_url: string;
  commit: {
    message: string;
    author: {
      name: string;
      date: string;
    };
  };
}>;

export interface GitHubPullRequest {
  id: number;
  title: string;
  url: string;
  repositoryFullName: string;
  updatedAt: string;
  labels: string[];
}

export interface GitHubRepo {
  id: number;
  name: string;
  fullName: string;
  url: string;
  isPrivate: boolean;
  pushedAt: string;
  updatedAt: string;
  defaultBranch: string;
  ownerLogin: string;
  ownerAvatarUrl: string;
}

export interface GitHubCommit {
  sha: string;
  url: string;
  message: string;
  authorName: string;
  authoredAt: string;
}

async function githubRequest<T>(path: string, token: string): Promise<T> {
  const response = await fetch(`${GITHUB_API_BASE_URL}${path}`, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': GITHUB_API_VERSION,
    },
  });

  if (!response.ok) {
    let message = `GitHub request failed with status ${response.status}`;

    try {
      const errorBody = (await response.json()) as { message?: string };
      if (errorBody.message) {
        message = errorBody.message;
      }
    } catch {
      // Fall back to the default message if GitHub does not return JSON.
    }

    throw new Error(message);
  }

  return (await response.json()) as T;
}

async function getViewerLogin(token: string): Promise<string> {
  const cachedLogin = viewerLoginCache.get(token);
  if (cachedLogin) {
    return cachedLogin;
  }

  const viewer = await githubRequest<{ login: string }>('/user', token);
  viewerLoginCache.set(token, viewer.login);
  return viewer.login;
}

function getRepoApiPath(repoFullName: string): string {
  const [owner, ...repoNameParts] = repoFullName.split('/');
  const repoName = repoNameParts.join('/');

  if (!owner || !repoName) {
    throw new Error(`Invalid repository name: ${repoFullName}`);
  }

  return `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repoName)}`;
}

function getRepositoryFullName(repositoryUrl: string): string {
  return repositoryUrl.replace(`${GITHUB_API_BASE_URL}/repos/`, '');
}

function getCommitHeadline(message: string): string {
  return message.split('\n')[0]?.trim() || message.trim();
}

export async function getOpenPRCount(token: string): Promise<number> {
  const viewerLogin = await getViewerLogin(token);
  const params = new URLSearchParams({
    q: `is:pr state:open author:${viewerLogin}`,
    per_page: '1',
  });

  const response = await githubRequest<GitHubSearchIssueResponse>(
    `/search/issues?${params.toString()}`,
    token
  );

  return response.total_count;
}

export async function getOpenPRs(
  token: string,
  perPage = 25
): Promise<GitHubPullRequest[]> {
  const viewerLogin = await getViewerLogin(token);
  const params = new URLSearchParams({
    q: `is:pr state:open author:${viewerLogin}`,
    sort: 'updated',
    order: 'desc',
    per_page: String(perPage),
  });

  const response = await githubRequest<GitHubSearchIssueResponse>(
    `/search/issues?${params.toString()}`,
    token
  );

  return response.items.map((pullRequest) => ({
    id: pullRequest.id,
    title: pullRequest.title,
    url: pullRequest.html_url,
    repositoryFullName: getRepositoryFullName(pullRequest.repository_url),
    updatedAt: pullRequest.updated_at,
    labels: pullRequest.labels.map((label) => label.name),
  }));
}

export async function getRepos(token: string, perPage = 25): Promise<GitHubRepo[]> {
  const params = new URLSearchParams({
    sort: 'pushed',
    direction: 'desc',
    affiliation: 'owner,collaborator,organization_member',
    per_page: String(perPage),
  });

  const response = await githubRequest<GitHubRepoResponse>(
    `/user/repos?${params.toString()}`,
    token
  );

  return response.map((repo) => ({
    id: repo.id,
    name: repo.name,
    fullName: repo.full_name,
    url: repo.html_url,
    isPrivate: repo.private,
    pushedAt: repo.pushed_at,
    updatedAt: repo.updated_at,
    defaultBranch: repo.default_branch,
    ownerLogin: repo.owner.login,
    ownerAvatarUrl: repo.owner.avatar_url,
  }));
}

export async function getRecentCommits(
  token: string,
  repoFullName: string,
  limit = 5
): Promise<GitHubCommit[]> {
  const params = new URLSearchParams({
    per_page: String(limit),
  });

  const response = await githubRequest<GitHubCommitResponse>(
    `${getRepoApiPath(repoFullName)}/commits?${params.toString()}`,
    token
  );

  return response.map((commit) => ({
    sha: commit.sha,
    url: commit.html_url,
    message: getCommitHeadline(commit.commit.message),
    authorName: commit.commit.author.name,
    authoredAt: commit.commit.author.date,
  }));
}

export async function getLastCommitMessage(token: string): Promise<string | null> {
  const repos = await getRepos(token, 1);
  const latestRepo = repos[0];

  if (!latestRepo) {
    return null;
  }

  const commits = await getRecentCommits(token, latestRepo.fullName, 1);
  return commits[0]?.message ?? null;
}
