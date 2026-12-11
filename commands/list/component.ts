import type { PluginAgentDefaults } from '@src/core/plugin';
import type { WebAction, WebNode, WebNodeRoot } from '@src/web/ui-schema';
import { row, stack, textBlock, textNode } from '@src/web/widgets';

import { formatContextLine, formatNextRun } from '../../format';
import type { JobAiSettings } from '../../settings';
import type { Job } from '../../types';

const jobListStylesheet = {
  id: 'job-list-web',
  cssText: `
    .web-form.job-ai-prompt-form.web-form--stacked {
      gap: 0.35rem;
      margin-top: 0.25rem;
      padding: 0.65rem;
      border: 1px solid color-mix(in srgb, var(--color-border) 75%, transparent);
      background: color-mix(in srgb, var(--color-surface-alt) 94%, var(--color-warning) 6%);
    }

    .web-text.job-panel-label {
      font-size: 0.78rem;
      font-weight: 800;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--color-text-muted);
    }
  `,
} as const;

function deleteJobAction(params: {
  command: string;
  jobId: number;
}): WebAction {
  return {
    type: 'command',
    command: params.command,
    subcommand: 'delete',
    arguments: { id: params.jobId },
    options: {},
    recordInTimeline: false,
    refresh: {
      command: params.command,
      subcommand: 'list',
      arguments: {},
      options: {},
    },
  };
}

function executeJobAction(params: {
  command: string;
  jobId: number;
}): WebAction {
  return {
    type: 'command',
    command: params.command,
    subcommand: 'run',
    arguments: { id: params.jobId },
    options: {},
    recordInTimeline: false,
    refresh: listRefresh(params.command),
  };
}

function showJobLogsAction(params: {
  command: string;
  jobId: number;
  jobName: string;
}): WebAction {
  return {
    type: 'command',
    command: params.command,
    subcommand: 'logs',
    arguments: { id: params.jobId },
    options: {},
    recordInTimeline: false,
    surface: 'modal',
    modalTitle: `Job logs: ${params.jobName}`,
  };
}

function updateJobAction(params: {
  command: string;
  jobId: number;
  jobName: string;
}): WebAction {
  return {
    type: 'command',
    command: params.command,
    subcommand: 'update',
    arguments: { id: params.jobId },
    options: {},
    recordInTimeline: false,
    surface: 'modal',
    modalTitle: `Update job: ${params.jobName}`,
  };
}

function setJobEnabledAction(params: {
  command: string;
  jobId: number;
  enabled: boolean;
}): WebAction {
  return {
    type: 'command',
    command: params.command,
    subcommand: params.enabled ? 'enable' : 'disable',
    arguments: { id: params.jobId },
    options: {},
    recordInTimeline: false,
    refresh: listRefresh(params.command),
  };
}

function listRefresh(command: string) {
  return {
    command,
    subcommand: 'list',
    arguments: {},
    options: {},
  };
}

function jobSettingsAction(command: string): WebAction {
  return {
    type: 'command',
    command,
    subcommand: 'settings',
    arguments: {},
    options: {},
    surface: 'modal',
    modalTitle: 'Job AI backend and model selection',
    recordInTimeline: false,
  };
}

function aiConfigurationAction(): WebAction {
  return {
    type: 'command',
    command: 'skills',
    subcommand: 'manager',
    arguments: {},
    options: {},
    surface: 'modal',
    modalTitle: 'AI Configuration',
    recordInTimeline: false,
  };
}

function linkButton(label: string, action: WebAction): WebNode {
  return {
    type: 'element',
    tag: 'button',
    props: {
      label,
      className: 'web-button--link',
      action,
    },
    children: [],
  };
}

type AiIncludeOptionProps = {
  name: string;
  checked: boolean;
  linkLabel: string;
  action: WebAction;
  suffix: string | null;
};

function aiIncludeOption(props: AiIncludeOptionProps): WebNode {
  return {
    type: 'element',
    tag: 'row',
    props: { gap: 'xs', itemAlign: 'center' },
    children: [
      {
        type: 'element',
        tag: 'checkbox',
        props: {
          formFieldName: props.name,
          checked: props.checked,
          className: 'web-checkbox--retro',
        },
        children: [],
      },
      { type: 'text', value: 'Include' },
      linkButton(props.linkLabel, props.action),
      ...(props.suffix ? [{ type: 'text' as const, value: props.suffix }] : []),
    ],
  };
}

type BuildListAiCommandFormProps = {
  command: string;
  aiSettings: JobAiSettings | null;
  agentDefaults: PluginAgentDefaults | null;
  effectiveModel: string | null;
};

function buildListAiCommandForm({
  command,
  aiSettings,
  agentDefaults,
  effectiveModel,
}: BuildListAiCommandFormProps): WebNode {
  const settings =
    aiSettings ??
    ({
      backend: null,
      modelSource: 'core',
      model: null,
      runtimeContext: false,
      workspaceInstructions: false,
      agentsInstructions: false,
      userInstructions: '',
      includeUserInstructions: true,
    } satisfies JobAiSettings);

  const defaults =
    agentDefaults ??
    ({
      backend: 'opencode',
      provider: 'local',
      modelSource: 'core',
      model: null,
      effectiveModel: 'opencode/big-pickle',
      workspaceTarget: 'parent',
    } satisfies PluginAgentDefaults);

  const backend = settings.backend ?? defaults.backend;
  const source = settings.modelSource || defaults.modelSource || 'core';
  const model = effectiveModel ?? settings.model ?? defaults.effectiveModel;

  return {
    type: 'element',
    tag: 'form',
    props: {
      className:
        'web-form web-form--stacked web-form--ai-prompt job-ai-prompt-form',
      formOptionFieldNames: [
        'include_user_instructions',
        'runtime_context',
        'workspace_instructions',
        'agents_instructions',
      ],
      action: {
        type: 'command',
        command,
        subcommand: 'ai',
        arguments: { prompt: '' },
        options: { save_selections: true },
        recordInTimeline: true,
        refresh: listRefresh(command),
      },
    },
    children: [
      {
        type: 'element',
        tag: 'text',
        props: { className: 'job-panel-label' },
        children: [{ type: 'text', value: 'Edit with AI' }],
      },
      {
        type: 'element',
        tag: 'row',
        props: { gap: 'xs', itemAlign: 'center' },
        children: [
          {
            type: 'text',
            value: `Backend ${backend}, Source ${source}, Model ${model}`,
          },
          linkButton('Manage', jobSettingsAction(command)),
        ],
      },
      aiIncludeOption({
        name: 'include_user_instructions',
        checked: settings.includeUserInstructions,
        linkLabel: 'Job User Instructions',
        action: jobSettingsAction(command),
        suffix: settings.userInstructions ? null : '(empty)',
      }),
      {
        type: 'element',
        tag: 'textArea',
        props: {
          formFieldName: 'prompt',
          inputPlaceholder:
            'Add jobs using a prompt like "Remind me to check email tomorrow at 9am"',
          maxRows: 4,
          storyTargetId: 'job-ai-prompt-text',
        },
      },
      aiIncludeOption({
        name: 'runtime_context',
        checked: settings.runtimeContext,
        linkLabel: 'Runtime Context',
        action: aiConfigurationAction(),
        suffix: null,
      }),
      aiIncludeOption({
        name: 'workspace_instructions',
        checked: settings.workspaceInstructions,
        linkLabel: 'Workspace Instructions',
        action: aiConfigurationAction(),
        suffix: null,
      }),
      aiIncludeOption({
        name: 'agents_instructions',
        checked: settings.agentsInstructions,
        linkLabel: 'AGENTS.md Instructions',
        action: aiConfigurationAction(),
        suffix: null,
      }),
      {
        type: 'element',
        tag: 'row',
        props: { className: 'web-form__actions' },
        children: [
          {
            type: 'element',
            tag: 'button',
            props: {
              label: 'Run AI',
              htmlType: 'submit',
              storyTargetId: 'job-ai-prompt-submit',
            },
          },
        ],
      },
    ],
  };
}

function jobScheduleLabel(job: Job): string {
  if (job.execution_type !== 'cron') {
    return `${job.schedule_description} (once)`;
  }

  return job.max_runs != null
    ? `${job.schedule_description} (max ${job.max_runs})`
    : job.schedule_description;
}

function jobCard(params: {
  command: string;
  job: Job;
  focused: boolean;
}): WebNode {
  const { command, job, focused } = params;
  const enabled = Boolean(job.enabled);
  const typeLabel = job.execution_type === 'cron' ? 'cron' : 'one-time';

  return {
    type: 'element',
    tag: 'treeItem',
    props: {
      id: `job-tree-item-${job.id}`,
      defaultExpanded: focused,
      ...(focused ? { focused: true } : {}),
    },
    summary: row(
      [
        {
          type: 'element',
          tag: 'stack',
          props: { gap: 'xs', fill: true },
          children: [
            row(
              [
                {
                  type: 'element',
                  tag: 'text',
                  props: { weight: 'semibold' },
                  children: [textNode(job.name)],
                },
                {
                  type: 'element',
                  tag: 'text',
                  props: { tone: 'muted', size: 'sm' },
                  children: [textNode(`#${job.id}`)],
                },
              ],
              'xs',
            ),
            row(
              [
                {
                  type: 'element',
                  tag: 'badge',
                  props: {
                    label: enabled ? 'enabled' : 'disabled',
                    tone: enabled ? 'success' : 'muted',
                    size: 'sm',
                  },
                },
                {
                  type: 'element',
                  tag: 'badge',
                  props: { label: typeLabel, tone: 'info', size: 'sm' },
                },
              ],
              'xs',
            ),
          ],
        },
        {
          type: 'element',
          tag: 'overflowMenu',
          props: {
            label: '⋮',
            buttonVariant: 'icon',
          },
          children: [
            {
              type: 'element',
              tag: 'menuItem',
              props: {
                label: 'Execute job',
                action: executeJobAction({ command, jobId: job.id }),
              },
            },
            {
              type: 'element',
              tag: 'menuItem',
              props: {
                label: 'Show logs',
                action: showJobLogsAction({
                  command,
                  jobId: job.id,
                  jobName: job.name,
                }),
              },
            },
            {
              type: 'element',
              tag: 'menuItem',
              props: {
                label: 'Update',
                action: updateJobAction({
                  command,
                  jobId: job.id,
                  jobName: job.name,
                }),
              },
            },
            {
              type: 'element',
              tag: 'menuItem',
              props: {
                label: enabled ? 'Disable' : 'Enable',
                tone: enabled ? 'warning' : 'success',
                action: setJobEnabledAction({
                  command,
                  jobId: job.id,
                  enabled: !enabled,
                }),
              },
            },
            {
              type: 'element',
              tag: 'menuItem',
              props: {
                label: 'Delete',
                tone: 'danger',
                action: deleteJobAction({ command, jobId: job.id }),
              },
            },
          ],
        },
      ],
      'sm',
    ),
    children: [
      row(
        [
          {
            type: 'element',
            tag: 'stack',
            props: { gap: 'xs', fill: true },
            children: [
              row(
                [
                  textBlock(`Next: ${formatNextRun(job.next_run_at)}`, 'muted'),
                  ...(job.next_run_at === null
                    ? []
                    : [
                        textBlock('·', 'muted'),
                        {
                          type: 'element' as const,
                          tag: 'countdown' as const,
                          renderKey: `job-next-countdown-${job.id}`,
                          props: {
                            targetTimestamp: Math.floor(job.next_run_at / 1000),
                            tone: 'muted' as const,
                          },
                          children: [],
                        },
                      ]),
                ],
                'xs',
              ),
              textBlock(`Schedule: ${jobScheduleLabel(job)}`, 'muted'),
              textBlock(`Context: ${formatContextLine(job)}`, 'muted'),
              textBlock(`Prompt: ${job.prompt}`, 'muted'),
            ],
          },
        ],
        'sm',
      ),
    ],
  };
}

export type RenderJobListWithFocusProps = {
  command: string;
  prefix: string;
  jobs: Job[];
  focusedJobId: number | null;
  aiSettings: JobAiSettings | null;
  agentDefaults: PluginAgentDefaults | null;
  effectiveModel: string | null;
};

export function renderJobListWithFocus(
  params: RenderJobListWithFocusProps,
): WebNodeRoot {
  return {
    kind: 'ui',
    version: 1,
    meta: { command: params.command, subcommand: 'list' },
    widgetHelp: {
      title: 'Job scheduler',
      body: [
        'Schedule recurring or one-time tasks by giving natural prompts like "Remind me of a meeting on Monday morning."',
      ],
      stories: [
        {
          id: 'job-schedule-ai',
          title: 'Schedule a recurring agent job',
          description:
            'Use the Jobs widget AI prompt to draft and confirm a recurring agent workflow.',
          pluginAlias: params.command,
          iconUrl: '/plugin-icons/job/commands__list__renderers__clock.svg',
        },
      ],
    },
    stylesheets: [jobListStylesheet],
    tree: stack([
      ...(params.jobs.length === 0
        ? [textBlock('No jobs. Use the form below to add one.', 'muted')]
        : [
            {
              type: 'element' as const,
              tag: 'tree' as const,
              props: {
                gap: 'xs' as const,
                ui: 'job-tree',
              },
              children: params.jobs.map((job) =>
                jobCard({
                  command: params.command,
                  job,
                  focused: job.id === params.focusedJobId,
                }),
              ),
            },
          ]),
      buildListAiCommandForm({
        command: params.command,
        aiSettings: params.aiSettings,
        agentDefaults: params.agentDefaults,
        effectiveModel: params.effectiveModel,
      }),
    ]),
  };
}

export type RenderJobListComponentProps = {
  command: string;
  prefix: string;
  jobs: Job[];
};

export function renderJobListComponent(
  params: RenderJobListComponentProps,
): WebNodeRoot {
  return renderJobListWithFocus({
    ...params,
    focusedJobId: null,
    aiSettings: null,
    agentDefaults: null,
    effectiveModel: null,
  });
}
