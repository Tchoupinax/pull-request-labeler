/** Gitea and Forgejo serve their API under /api/v1, GitHub Enterprise under /api/v3. */
export function isGitea(apiUrl: string): boolean {
  return /\/api\/v1\/?$/.test(apiUrl);
}

export function isGitHubDotCom(apiUrl: string): boolean {
  return /^https:\/\/api\.github\.com\/?$/.test(apiUrl);
}

export function isNotFound(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 404
  );
}
