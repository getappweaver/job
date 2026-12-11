// ---------------------------------------------------------------------------
// plugins/job/commands/ai/handle-job-ai.ts — DM/slash `ai` subcommand
// ---------------------------------------------------------------------------

import type { Database } from 'bun:sqlite';

import type { PluginIdentity } from '@src/core/plugin';
import type { MessageSource } from '@src/messaging';

import type { JobCommandContext } from '../../command-context';
import { createDraftSessionId, storeDraft } from '../../drafts';
import { getJobAiSettings, saveJobAiSettings } from '../../settings';
import type { JobDraftInput } from '../../types';

import { generateCreateWithParams } from './generate';
import { buildJobCreateSystemPrompt } from './prompts';
import { runDraftSessionInteractive } from './session';

export type HandleJobAiProps = {
  args: string[];
  options: Record<string, unknown>;
  prefix: string;
  source: MessageSource;
  identity: PluginIdentity;
  pluginDb: Database;
  ctx: JobCommandContext;
};

export async function handleJobAi({
  args,
  options,
  prefix,
  source,
  identity,
  pluginDb,
  ctx,
}: HandleJobAiProps): Promise<string> {
  const userPrompt = args.join(' ').trim();
  const alias = identity.alias;

  if (!userPrompt) {
    return `Usage: ${prefix}${alias} ai <natural language request>\nExample: ${prefix}${alias} ai send me a morning brief every day at 8am`;
  }

  if (options.save_selections === true) {
    const currentSettings = getJobAiSettings(pluginDb);

    saveJobAiSettings(pluginDb, {
      ...currentSettings,
      includeUserInstructions: options.include_user_instructions === true,
      runtimeContext: options.runtime_context === true,
      workspaceInstructions: options.workspace_instructions === true,
      agentsInstructions: options.agents_instructions === true,
    });
  }

  const systemPrompt = buildJobCreateSystemPrompt(userPrompt);

  let draftInput: JobDraftInput;

  try {
    draftInput = await generateCreateWithParams({
      systemPrompt,
      agent: ctx.agent,
      db: pluginDb,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);

    return `Failed to generate or validate job parameters: ${msg}`;
  }

  const sessionId = createDraftSessionId();

  storeDraft(pluginDb, {
    sessionId,
    kind: 'create',
    input: draftInput,
    originalPrompt: userPrompt,
  });

  return runDraftSessionInteractive({
    prefix,
    alias,
    db: pluginDb,
    ctx,
    identity,
    sessionId,
    source,
  });
}
