import type { WebNodeRoot } from '@src/web/ui-schema';

import { listJobs } from '../../db';
import { getJobAiSettings } from '../../settings';
import type { JobCommandAdapterParams } from '../../types';

import { renderListText } from './renderers/text';
import { renderListWeb } from './renderers/web';

export function adaptListCommand(
  params: JobCommandAdapterParams,
): string | WebNodeRoot {
  const jobs = listJobs(params.db);

  if (params.source === 'web') {
    const aiSettings = getJobAiSettings(params.db);

    return renderListWeb({
      command: params.alias,
      prefix: params.prefix,
      jobs,
      focusedJobId: null,
      aiSettings,
      agentDefaults: params.ctx.agent.getDefaults(),
      effectiveModel: params.ctx.agent.getEffectiveModel({
        backend: aiSettings.backend,
        model: aiSettings.model,
        workspaceTarget: null,
      }),
    });
  }

  return renderListText({
    prefix: params.prefix,
    alias: params.alias,
    jobs,
  });
}
