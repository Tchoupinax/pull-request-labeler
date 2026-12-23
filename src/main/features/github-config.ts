import { parseConfig } from "./load-config";
import type { LabelerConfig } from "./types";

const TIMEOUT_MS = 10_000;

/**
 * Read the config from a public repository of github.com (default branch).
 * The token belongs to the server that runs the action, so it is never sent.
 */
export async function loadConfigFromGitHub(
  owner: string,
  repo: string,
  path: string,
): Promise<LabelerConfig | null> {
  const url = new URL(
    `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${path}`,
  );

  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (response.status === 404) {
    return null;
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${response.status} for ${url.href}`);
  }

  return parseConfig(await response.text());
}
