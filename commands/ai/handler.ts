import type { MessageSource } from '@src/messaging';

import type { BaseProps } from '../../command-context';

import { handleJobAi } from './handle-job-ai';

export async function handleAiCommand(
  props: BaseProps & {
    source: MessageSource;
    promptTokens: string[];
    options: Record<string, unknown>;
  },
): Promise<string> {
  const { prefix, source, ctx, identity, db, promptTokens, options } = props;

  return handleJobAi({
    args: promptTokens,
    options,
    prefix,
    source,
    identity,
    pluginDb: db,
    ctx,
  });
}
