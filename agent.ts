import type { Database } from 'bun:sqlite';

import type {
  PluginAgentRunResult,
  PluginAgentService,
} from '@src/core/plugin';

import { getJobAiSettings } from './settings';

export type RunJobAiAgentProps = {
  agent: PluginAgentService;
  prompt: string;
  db: Database;
};

export async function runJobAiAgent({
  agent,
  prompt,
  db,
}: RunJobAiAgentProps): Promise<PluginAgentRunResult> {
  const settings = getJobAiSettings(db);

  const hasContext =
    settings.runtimeContext ||
    settings.workspaceInstructions ||
    settings.agentsInstructions ||
    (settings.includeUserInstructions && settings.userInstructions.length > 0);

  return agent.run({
    prompt,
    sessionId: null,
    workspaceTarget: null,
    modelSourceId: settings.modelSource || 'core',
    modelId: settings.model,
    cwd: null,
    onAgentStreamChunk: null,
    abortSignal: null,
    context: hasContext
      ? {
          runtimeContext: settings.runtimeContext,
          workspaceInstructions: settings.workspaceInstructions,
          agentsInstructions: settings.agentsInstructions,
          extraInstructions:
            settings.includeUserInstructions && settings.userInstructions
              ? settings.userInstructions
              : null,
        }
      : null,
  });
}
