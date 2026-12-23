import * as core from "@actions/core";
import { getOctokit } from "@actions/github";
import { Context } from "@actions/github/lib/context";

import { isGitea } from "./server";

// Colour GitHub gives to the labels it creates.
const NEW_LABEL_COLOR = "ededed";

type Label = { id: number; name: string };

export async function writeLabels(
  octokit: ReturnType<typeof getOctokit>,
  context: Context,
  currentLabels: Array<Label>,
  labelsToAdd: Array<string>,
  labelsToRemove: Array<string>,
) {
  const owner = context.repo.owner;
  const repo = context.repo.repo;
  const issueNumber = context.issue.number;
  const gitea = isGitea(context.apiUrl);
  const current = new Map(currentLabels.map(label => [label.name, label]));

  // A label can be listed twice, by its own rule and by an automatic feature.
  const toRemove = new Set(labelsToRemove);
  core.info(`Labels to remove [${[...toRemove].join(",")}]`);
  for (const name of toRemove) {
    const label = current.get(name);
    if (label) {
      await octokit.rest.issues.removeLabel({
        owner,
        repo,
        issue_number: issueNumber,
        // Gitea expects the id of the label where GitHub expects its name.
        name: gitea ? String(label.id) : name,
      });
      core.info(`Removed label (sync): ${name}`);
    }
  }

  const toAdd = new Set(labelsToAdd);
  core.info(`Labels to add [${[...toAdd].join(",")}]`);
  for (const name of toAdd) {
    if (current.has(name)) {
      continue;
    }

    const addLabel = () =>
      octokit.rest.issues.addLabels({
        owner,
        repo,
        issue_number: issueNumber,
        labels: [name],
      });

    const response = await addLabel();
    // GitHub creates a missing label. Gitea ignores it and answers 200.
    if (gitea && !response.data.some((label: { name: string }) => label.name === name)) {
      await octokit.rest.issues.createLabel({
        owner,
        repo,
        name,
        color: NEW_LABEL_COLOR,
      });
      await addLabel();
    }
    core.info(`Added label: ${name}`);
  }
}
