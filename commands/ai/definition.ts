import type { SubcommandDefinition } from '@src/system/command-definition';

export const aiDefinition = (
  prefix: string,
  alias: string,
): SubcommandDefinition => ({
  name: 'ai',
  summary:
    'Create a job draft from natural language (requires an agent backend).',
  aliases: [],
  arguments: [
    {
      name: 'prompt',
      summary: 'Natural-language description of the schedule and task.',
      kind: 'string',
      required: false,
      variadic: true,
    },
  ],
  options: [
    {
      name: 'save_selections',
      flag: '--save-selections',
      summary: 'Persist the supplied Job AI inclusion selections.',
      kind: 'boolean',
      required: false,
    },
    {
      name: 'include_user_instructions',
      flag: '--include-user-instructions',
      summary: 'Include saved Job User Instructions.',
      kind: 'boolean',
      required: false,
    },
    {
      name: 'runtime_context',
      flag: '--runtime-context',
      summary: 'Include AppWeaver runtime context.',
      kind: 'boolean',
      required: false,
    },
    {
      name: 'workspace_instructions',
      flag: '--workspace-instructions',
      summary: 'Include configured workspace instructions.',
      kind: 'boolean',
      required: false,
    },
    {
      name: 'agents_instructions',
      flag: '--agents-instructions',
      summary: 'Include AGENTS.md instructions.',
      kind: 'boolean',
      required: false,
    },
  ],
  examples: [
    `${prefix}${alias} ai daily summary every weekday at 9am`,
    `${prefix}${alias} ai remind me in 15 minutes to check the logs`,
  ],
});
