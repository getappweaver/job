import type { PluginAgentDefaults } from '@src/core/plugin';
import type { WebNodeRoot } from '@src/web/ui-schema';

import type { JobAiSettings } from '../../../settings';
import type { Job } from '../../../types';

import { renderJobListWithFocus } from '../component';

export type RenderListWebProps = {
  command: string;
  prefix: string;
  jobs: Job[];
  focusedJobId: number | null;
  aiSettings: JobAiSettings | null;
  agentDefaults: PluginAgentDefaults | null;
  effectiveModel: string | null;
};

export function renderListWeb(params: RenderListWebProps): WebNodeRoot {
  return renderJobListWithFocus(params);
}
