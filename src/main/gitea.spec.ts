import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import "./__tests__/integration-mocks";
import { setConfigLabelerAndPRContext } from "./__tests__/integration-helpers";
import {
  mockAddLabels,
  mockContext,
  mockCreateLabel,
  mockInputs,
  mockListLabelsOnIssue,
  mockRemoveLabel,
  mockReposGet,
} from "./__tests__/integration-mocks";
import { isGitea } from "./server";

const GITEA_API = "https://git.example.com/api/v1";
const config = `
labels:
- label: feat
  sync: true
  matcher: { title: "^feat" }
- label: fix
  sync: true
  matcher: { title: "^fix" }
`;
const mockFetch = vi.fn();

const run = async () => {
  const { main } = await import("./index");
  await main();
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.stubGlobal("fetch", mockFetch);
  mockContext.apiUrl = GITEA_API;
  mockInputs["config-repo"] = "octo/shared";
  mockInputs["config-path"] = "labels/config.yml";
  setConfigLabelerAndPRContext({ labels: [] }, { title: "fix: x" });
  mockReposGet.mockRejectedValue(
    Object.assign(new Error("not found"), { status: 404 }),
  );
  mockListLabelsOnIssue.mockResolvedValue({ data: [{ id: 7, name: "feat" }] });
  mockAddLabels.mockResolvedValue({ data: [{ id: 8, name: "fix" }] });
  mockFetch.mockImplementation(() => Promise.resolve(new Response(config)));
});

afterEach(() => {
  vi.unstubAllGlobals();
  mockContext.apiUrl = "https://api.github.com";
  delete mockInputs["config-repo"];
  delete mockInputs["config-path"];
});

describe("integration: Gitea", () => {
  it("reads a config repository missing on the server from github.com", async () => {
    await run();

    const [url, options] = mockFetch.mock.calls[0] as [URL, RequestInit];
    expect(url.href).toBe(
      "https://raw.githubusercontent.com/octo/shared/HEAD/labels/config.yml",
    );
    // The token of the server must not reach GitHub.
    expect(options.headers).toBeUndefined();
    expect(mockAddLabels).toHaveBeenCalledTimes(1);
  });

  it("removes a label by id", async () => {
    await run();

    expect(mockRemoveLabel).toHaveBeenCalledWith(
      expect.objectContaining({ name: "7" }),
    );
  });

  it("creates a label the server ignored, then adds it", async () => {
    mockAddLabels.mockResolvedValueOnce({ data: [] });

    await run();

    expect(mockCreateLabel).toHaveBeenCalledWith(
      expect.objectContaining({ name: "fix" }),
    );
    expect(mockAddLabels).toHaveBeenCalledTimes(2);
  });

  it("fails when github.com does not have the file either", async () => {
    mockFetch.mockResolvedValue(new Response("", { status: 404 }));

    await expect(run()).rejects.toThrow("labels/config.yml in octo/shared");
  });
});

describe("integration: github.com", () => {
  it("never falls back, and names the missing repository", async () => {
    mockContext.apiUrl = "https://api.github.com";

    await expect(run()).rejects.toThrow("octo/shared not found");
    expect(mockFetch).not.toHaveBeenCalled();
  });

  it("removes a label listed twice only once", async () => {
    mockContext.apiUrl = "https://api.github.com";
    delete mockInputs["config-repo"];
    delete mockInputs["config-path"];
    setConfigLabelerAndPRContext(
      {
        automaticFeatures: { majorPackagesUpgradedTriggersMajorLabel: true },
        labels: [
          { label: "semver:major", sync: true, matcher: { title: "BREAKING" } },
        ],
      },
      { title: "fix: x" },
    );
    mockListLabelsOnIssue.mockResolvedValue({
      data: [{ id: 7, name: "semver:major" }],
    });

    await run();

    expect(mockRemoveLabel).toHaveBeenCalledTimes(1);
  });
});

describe("isGitea", () => {
  it("tells Gitea from GitHub Enterprise", () => {
    expect(isGitea(GITEA_API)).toBe(true);
    expect(isGitea("https://github.example.com/api/v3")).toBe(false);
    expect(isGitea("https://api.github.com")).toBe(false);
  });
});
