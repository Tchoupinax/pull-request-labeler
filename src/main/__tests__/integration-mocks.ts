import { vi } from "vitest";

export const mockAddLabels = vi.fn();
export const mockRemoveLabel = vi.fn();
export const mockGetContent = vi.fn();
export const mockPullsGet = vi.fn();
export const mockReposGet = vi.fn();
export const mockPaginate = vi.fn();
export const mockListLabelsOnIssue = vi.fn();
export const mockCreateLabel = vi.fn();
export const mockInputs: Record<string, string> = {};
export const mockContext = {
  apiUrl: "https://api.github.com",
  eventName: "pull_request",
  repo: { owner: "test-owner", repo: "test-repo" },
  issue: { number: 42 },
};

vi.mock("@actions/core", () => ({
  getInput: vi.fn((name: string) =>
    name === "github-token" ? "fake-token" : (mockInputs[name] ?? ""),
  ),
  info: vi.fn(),
  setFailed: vi.fn(),
}));

vi.mock("@actions/github", () => ({
  getOctokit: () => ({
    rest: {
      pulls: { get: mockPullsGet },
      repos: { get: mockReposGet, getContent: mockGetContent },
      issues: {
        addLabels: mockAddLabels,
        createLabel: mockCreateLabel,
        removeLabel: mockRemoveLabel,
        listLabelsOnIssue: mockListLabelsOnIssue,
      },
    },
    paginate: mockPaginate,
  }),
  get context() {
    return mockContext;
  },
}));
