import type { getOctokit } from "@actions/github";

import yaml from "js-yaml";

import type { LabelerConfig } from "./types";

type Port = {
  octokit: ReturnType<typeof getOctokit>;
  owner: string;
  repo: string;
  ref: string;
  configPath?: string;
};

export function resolveConfigPath(configPath: string | undefined): string {
  return configPath?.trim() || ".github/pull-request-labeler.yml";
}

export function parseConfig(content: string): LabelerConfig | null {
  const parsed = yaml.load(content);
  if (!parsed || typeof parsed !== "object") {
    return null;
  }

  return Array.isArray((parsed as LabelerConfig).labels)
    ? (parsed as LabelerConfig)
    : null;
}

/**
 * Load and parse labeler config from the repo at the given ref.
 */
export async function loadConfig(port: Port): Promise<LabelerConfig | null> {
  const {
    octokit,
    owner,
    repo,
    ref,
    configPath,
  } = port;
  const path = resolveConfigPath(configPath);

  try {
    const { data } = await octokit.rest.repos.getContent({
      owner,
      repo,
      path,
      ref,
    });
    if (Array.isArray(data) || !("content" in data)) {
      return null;
    }
    const content = data.content;
    if (typeof content !== "string") {
      return null;
    }
    const yamlStr = Buffer.from(content, "base64").toString("utf-8");
    return parseConfig(yamlStr);
  } catch {
    return null;
  }
}
