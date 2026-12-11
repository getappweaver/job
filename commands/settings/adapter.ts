import type { PluginAgentDefaults } from '@src/core/plugin';
import type { AgentBackendName } from '@src/db';
import type { WebNode, WebNodeRoot } from '@src/web/ui-schema';

import {
  getJobAiSettings,
  resetJobAiSettings,
  saveJobAiSettings,
  type JobAiSettings,
} from '../../settings';
import type { JobCommandAdapterParams } from '../../types';

type ElementProps = {
  tag: Extract<WebNode, { type: 'element' }>['tag'];
  props: Record<string, unknown>;
  children: WebNode[];
};

function text(value: string): WebNode {
  return { type: 'text', value };
}

function element({ tag, props, children }: ElementProps): WebNode {
  return { type: 'element', tag, props, children } as WebNode;
}

function optionalString(value: unknown): string | null | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return typeof value === 'string' ? value.trim() || null : undefined;
}

function parseBackend(value: unknown): AgentBackendName | null | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (value === '' || value === 'default') {
    return null;
  }

  if (value === 'opencode') {
    return 'opencode';
  }

  throw new Error('Backend must be opencode.');
}

function extractRawOptions(payload: unknown): Record<string, unknown> {
  if (typeof payload !== 'object' || payload === null) {
    return {};
  }

  const options = (payload as { options?: unknown }).options;

  if (
    typeof options !== 'object' ||
    options === null ||
    Array.isArray(options)
  ) {
    return {};
  }

  return options as Record<string, unknown>;
}

type OptionValueProps = {
  parsedOptions: Record<string, unknown>;
  rawOptions: Record<string, unknown>;
  key: string;
};

function optionValue({
  parsedOptions,
  rawOptions,
  key,
}: OptionValueProps): unknown {
  if (parsedOptions[key] !== undefined) {
    return parsedOptions[key];
  }

  if (key in rawOptions) {
    return rawOptions[key];
  }

  return undefined;
}

function formatSettings(settings: JobAiSettings): string {
  return [
    'Job AI settings:',
    `Backend: ${settings.backend ?? '(default)'}`,
    `Model Source: ${settings.modelSource}`,
    `Model: ${settings.model ?? '(default)'}`,
    `Job User Instructions: ${settings.userInstructions || '(empty)'}`,
  ].join('\n');
}

type RenderSettingsProps = {
  alias: string;
  settings: JobAiSettings;
  defaults: PluginAgentDefaults;
  sourceChoices: Array<{ alias: string; title: string }>;
  modelChoices: string[];
  message: string | null;
};

function renderSettings(props: RenderSettingsProps): WebNodeRoot {
  const sources =
    props.sourceChoices.length > 0
      ? props.sourceChoices
      : [{ alias: 'core', title: 'Core' }];

  const sourceAliases = sources.map((s) => s.alias);

  if (!sourceAliases.includes(props.settings.modelSource)) {
    sourceAliases.push(props.settings.modelSource);
  }

  const sourceLabels = Object.fromEntries(
    sources.map((s) => [s.alias, `${s.title} (${s.alias})`]),
  );

  const models =
    props.settings.model && !props.modelChoices.includes(props.settings.model)
      ? [props.settings.model, ...props.modelChoices]
      : props.modelChoices;

  const action = {
    type: 'command' as const,
    command: props.alias,
    subcommand: 'settings',
    arguments: {},
    options: {},
    surface: 'modal' as const,
    modalTitle: 'Job AI backend and model selection',
    recordInTimeline: false,
  };

  return {
    kind: 'ui',
    version: 1,
    meta: { command: props.alias, subcommand: 'settings' },
    tree: element({
      tag: 'stack',
      props: { gap: 'sm' },
      children: [
        ...(props.message
          ? [
              element({
                tag: 'text',
                props: { tone: 'success', size: 'sm' },
                children: [text(props.message)],
              }),
            ]
          : []),
        element({
          tag: 'form',
          props: {
            className: 'web-form web-form--stacked',
            formOptionFieldNames: [
              'backend',
              'model_source',
              'model',
              'user_instructions',
            ],
            action,
          },
          children: [
            element({
              tag: 'text',
              props: { weight: 'semibold', size: 'sm' },
              children: [text('AI backend')],
            }),
            element({
              tag: 'select',
              props: {
                formFieldName: 'backend',
                value: props.settings.backend ?? 'default',
                choices: ['default', 'opencode'],
                choiceLabels: {
                  default: `current (${props.defaults.backend})`,
                  cursor: 'cursor',
                  opencode: 'opencode',
                },
              },
              children: [],
            }),
            element({
              tag: 'text',
              props: { weight: 'semibold', size: 'sm' },
              children: [text('AI model source')],
            }),
            element({
              tag: 'select',
              props: {
                formFieldName: 'model_source',
                value: props.settings.modelSource,
                choices: sourceAliases,
                choiceLabels: sourceLabels,
              },
              children: [],
            }),
            element({
              tag: 'text',
              props: { weight: 'semibold', size: 'sm' },
              children: [text('AI model')],
            }),
            element({
              tag: 'textField',
              props: {
                formFieldName: 'model',
                value: props.settings.model ?? '',
                inputPlaceholder: props.defaults.effectiveModel,
                choices: ['reset', ...models],
                choiceLabels: { reset: 'Clear / use current' },
              },
              children: [],
            }),
            element({
              tag: 'text',
              props: { weight: 'semibold', size: 'sm' },
              children: [text('Job User Instructions')],
            }),
            element({
              tag: 'textArea',
              props: {
                formFieldName: 'user_instructions',
                value: props.settings.userInstructions,
                inputPlaceholder:
                  'Example: Default to weekday mornings at 9am and keep reminder messages concise.',
                maxRows: 10,
              },
              children: [],
            }),
            element({
              tag: 'row',
              props: { className: 'web-form__actions', gap: 'xs' },
              children: [
                element({
                  tag: 'button',
                  props: { label: 'Save', htmlType: 'submit' },
                  children: [],
                }),
                element({
                  tag: 'button',
                  props: {
                    label: 'Reset',
                    action: { ...action, options: { reset: true } },
                  },
                  children: [],
                }),
              ],
            }),
          ],
        }),
      ],
    }),
  };
}

export async function adaptSettingsCommand(
  params: JobCommandAdapterParams,
): Promise<string | WebNodeRoot> {
  const rawOptions =
    params.source === 'web' ? extractRawOptions(params.jsonPayload) : {};

  const reset =
    params.parsed.options.reset === true ||
    params.parsed.options.reset === 'true';

  let settings = getJobAiSettings(params.db);
  let message: string | null = null;

  if (reset) {
    settings = resetJobAiSettings(params.db);
    message = 'Reset Job AI settings.';
  } else {
    const backend = parseBackend(
      optionValue({
        parsedOptions: params.parsed.options,
        rawOptions,
        key: 'backend',
      }),
    );

    const modelSourceValue = optionalString(
      optionValue({
        parsedOptions: params.parsed.options,
        rawOptions,
        key: 'model_source',
      }) ??
        optionValue({
          parsedOptions: params.parsed.options,
          rawOptions,
          key: 'source',
        }),
    );

    const modelValue = optionalString(
      optionValue({
        parsedOptions: params.parsed.options,
        rawOptions,
        key: 'model',
      }),
    );

    const model = modelValue === 'reset' ? null : modelValue;

    const userInstructions = optionalString(
      optionValue({
        parsedOptions: params.parsed.options,
        rawOptions,
        key: 'user_instructions',
      }),
    );

    const hasUpdates =
      backend !== undefined ||
      modelSourceValue !== undefined ||
      model !== undefined ||
      userInstructions !== undefined;

    if (hasUpdates) {
      settings = saveJobAiSettings(params.db, {
        ...settings,
        backend: backend === undefined ? settings.backend : backend,
        modelSource:
          modelSourceValue === undefined
            ? settings.modelSource
            : modelSourceValue || 'core',
        model: model === undefined ? settings.model : model,
        userInstructions:
          userInstructions === undefined
            ? settings.userInstructions
            : (userInstructions ?? ''),
      });

      message = 'Saved Job AI settings.';
    }
  }

  if (params.source !== 'web') {
    return [message, formatSettings(settings)].filter(Boolean).join('\n\n');
  }

  const sourceChoices =
    (await params.ctx.agent.getAvailableModelSources?.().catch(() => [])) ?? [];

  const modelChoices = await params.ctx.agent
    .getAvailableModels({
      backend: settings.backend,
      modelSourceId: settings.modelSource,
    })
    .catch(() => []);

  return renderSettings({
    alias: params.alias,
    settings,
    defaults: params.ctx.agent.getDefaults(),
    sourceChoices,
    modelChoices,
    message,
  });
}
