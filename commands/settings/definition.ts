import type { SubcommandDefinition } from '@src/system/command-definition';

export const settingsDefinition = (
  prefix: string,
  alias: string,
): SubcommandDefinition => ({
  name: 'settings',
  summary: 'Show or update Job AI configuration.',
  aliases: ['config'],
  arguments: [],
  options: [
    {
      name: 'backend',
      flag: '--backend',
      summary: 'Backend override for Job AI.',
      kind: 'string',
      required: false,
      choices: ['opencode'],
    },
    {
      name: 'model_source',
      flag: '--source',
      summary: 'Model source for Job AI (default: core).',
      kind: 'string',
      required: false,
    },
    {
      name: 'model',
      flag: '--model',
      summary: 'Model override for Job AI.',
      kind: 'string',
      required: false,
    },
    {
      name: 'user_instructions',
      flag: '--user-instructions',
      summary: 'Persistent Job user instructions.',
      kind: 'string',
      required: false,
      webInput: 'textarea',
    },
    {
      name: 'reset',
      flag: '--reset',
      summary: 'Reset Job AI configuration.',
      kind: 'boolean',
      required: false,
    },
  ],
  examples: [
    `${prefix}${alias} settings`,
    `${prefix}${alias} settings --source ppq --model deepseek/deepseek-r1`,
    `${prefix}${alias} settings --reset`,
  ],
});
