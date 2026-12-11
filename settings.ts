import type { Database } from 'bun:sqlite';

type LegacyAgentBackendName = 'opencode' | 'cursor';

export type JobAiSettings = {
  backend: LegacyAgentBackendName | null;
  modelSource: string;
  model: string | null;
  runtimeContext: boolean;
  workspaceInstructions: boolean;
  agentsInstructions: boolean;
  userInstructions: string;
  includeUserInstructions: boolean;
};

const KEYS = {
  backend: 'ai_backend',
  modelSource: 'ai_model_source',
  model: 'ai_model',
  runtimeContext: 'ai_runtime_context',
  workspaceInstructions: 'ai_workspace_instructions',
  agentsInstructions: 'ai_agents_instructions',
  userInstructions: 'ai_user_instructions',
  includeUserInstructions: 'ai_include_user_instructions',
} as const;

type SetSettingProps = {
  db: Database;
  key: string;
  value: string | null;
};

function get(db: Database, key: string): string | null {
  const row = db
    .prepare('SELECT value FROM job_settings WHERE key = ?')
    .get(key) as { value: string | null } | undefined;

  return row?.value ?? null;
}

function set({ db, key, value }: SetSettingProps): void {
  if (value === null) {
    db.run('DELETE FROM job_settings WHERE key = ?', [key]);

    return;
  }

  db.run(
    `INSERT INTO job_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

function backend(value: string | null): LegacyAgentBackendName | null {
  return value === 'cursor' || value === 'opencode' ? 'opencode' : null;
}

export function getJobAiSettings(db: Database): JobAiSettings {
  return {
    backend: backend(get(db, KEYS.backend)),
    modelSource: get(db, KEYS.modelSource) || 'core',
    model: get(db, KEYS.model),
    runtimeContext: get(db, KEYS.runtimeContext) === 'true',
    workspaceInstructions: get(db, KEYS.workspaceInstructions) === 'true',
    agentsInstructions: get(db, KEYS.agentsInstructions) === 'true',
    userInstructions: get(db, KEYS.userInstructions) ?? '',
    includeUserInstructions: get(db, KEYS.includeUserInstructions) !== 'false',
  };
}

export function saveJobAiSettings(
  db: Database,
  settings: JobAiSettings,
): JobAiSettings {
  set({ db, key: KEYS.backend, value: settings.backend });

  set({
    db,
    key: KEYS.modelSource,
    value: settings.modelSource.trim() || 'core',
  });

  set({ db, key: KEYS.model, value: settings.model });

  set({
    db,
    key: KEYS.runtimeContext,
    value: String(settings.runtimeContext),
  });

  set({
    db,
    key: KEYS.workspaceInstructions,
    value: String(settings.workspaceInstructions),
  });

  set({
    db,
    key: KEYS.agentsInstructions,
    value: String(settings.agentsInstructions),
  });

  set({
    db,
    key: KEYS.userInstructions,
    value: settings.userInstructions.trim() || null,
  });

  set({
    db,
    key: KEYS.includeUserInstructions,
    value: String(settings.includeUserInstructions),
  });

  return getJobAiSettings(db);
}

export function resetJobAiSettings(db: Database): JobAiSettings {
  for (const key of Object.values(KEYS)) {
    set({ db, key, value: null });
  }

  set({ db, key: KEYS.modelSource, value: 'core' });

  return getJobAiSettings(db);
}
