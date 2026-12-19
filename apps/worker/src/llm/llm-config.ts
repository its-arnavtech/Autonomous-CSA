import { workerLogger } from '../observability/worker-logger';
import {
  LLMConfig,
  LLMProviderName,
  LLMTask,
  LLMTaskConfig,
} from './llm.types';

function parseIntEnv(
  name: string,
  defaultVal: number,
  min: number,
  max: number,
): number {
  const raw = process.env[name];
  if (!raw) return defaultVal;
  const val = parseInt(raw, 10);
  if (isNaN(val) || val < min || val > max) {
    throw new Error(
      `Invalid ${name}: expected integer ${min}-${max}, got "${raw}"`,
    );
  }
  return val;
}

function parseFloatEnv(
  name: string,
  defaultVal: number,
  min: number,
  max: number,
): number {
  const raw = process.env[name];
  if (!raw) return defaultVal;
  const val = parseFloat(raw);
  if (isNaN(val) || val < min || val > max) {
    throw new Error(
      `Invalid ${name}: expected number ${min}-${max}, got "${raw}"`,
    );
  }
  return val;
}

const VALID_PROVIDERS = [
  'deterministic',
  'simulated',
  'openai',
  'anthropic',
] as const;

const TASKS: LLMTask[] = ['ROUTER', 'RESOLVER', 'CRITIC'];

function parseProvider(name: string, fallback: LLMProviderName) {
  const raw = process.env[name] ?? fallback;

  if (!VALID_PROVIDERS.includes(raw as (typeof VALID_PROVIDERS)[number])) {
    throw new Error(
      `Invalid ${name} "${raw}". Valid values: ${VALID_PROVIDERS.join(', ')}`,
    );
  }

  return raw as LLMProviderName;
}

function defaultModel(provider: LLMProviderName, task: LLMTask) {
  switch (provider) {
    case 'simulated':
      return `simulated-${task.toLowerCase()}-v1`;
    case 'anthropic':
      return 'claude-3-5-haiku-20241022';
    case 'deterministic':
      return `deterministic-${task.toLowerCase()}-v1`;
    case 'openai':
    default:
      return 'gpt-4o-mini';
  }
}

function resolveApiKey(provider: LLMProviderName, task: LLMTask) {
  const taskKey = process.env[`AI_${task}_API_KEY`];
  if (taskKey) return taskKey;

  if (provider === 'openai') {
    return process.env.OPENAI_API_KEY ?? process.env.AI_API_KEY ?? null;
  }

  if (provider === 'anthropic') {
    return process.env.ANTHROPIC_API_KEY ?? process.env.AI_API_KEY ?? null;
  }

  return null;
}

function buildTaskConfig(
  task: LLMTask,
  provider: LLMProviderName,
  defaults: {
    timeoutMs: number;
    maxOutputTokens: number;
    temperature: number;
  },
): LLMTaskConfig {
  const taskProvider = parseProvider(`AI_${task}_PROVIDER`, provider);
  const apiKey = resolveApiKey(taskProvider, task);

  if (
    taskProvider !== 'deterministic' &&
    taskProvider !== 'simulated' &&
    !apiKey
  ) {
    workerLogger.warn('LLM task provider configured without API key', {
      task,
      provider: taskProvider,
      fallbackEnabled: process.env.AI_ENABLE_FALLBACK !== 'false',
    });
  }

  return {
    provider: taskProvider,
    apiKey,
    model:
      process.env[`AI_MODEL_${task}`] ?? defaultModel(taskProvider, task),
    timeoutMs: parseIntEnv(
      `AI_${task}_TIMEOUT_MS`,
      defaults.timeoutMs,
      1000,
      120000,
    ),
    maxOutputTokens: parseIntEnv(
      `AI_${task}_MAX_OUTPUT_TOKENS`,
      defaults.maxOutputTokens,
      50,
      4096,
    ),
    temperature: parseFloatEnv(
      `AI_${task}_TEMPERATURE`,
      defaults.temperature,
      0,
      2,
    ),
  };
}

export function loadLlmConfig(): LLMConfig {
  const provider = parseProvider('AI_PROVIDER', 'deterministic');
  const timeoutMs = parseIntEnv('AI_TIMEOUT_MS', 30000, 1000, 120000);
  const maxOutputTokens = parseIntEnv(
    'AI_MAX_OUTPUT_TOKENS',
    700,
    50,
    4096,
  );
  const temperature = parseFloatEnv('AI_TEMPERATURE', 0.2, 0, 2);
  const taskConfigs = Object.fromEntries(
    TASKS.map((task) => [
      task,
      buildTaskConfig(task, provider, {
        timeoutMs,
        maxOutputTokens,
        temperature,
      }),
    ]),
  ) as Record<LLMTask, LLMTaskConfig>;
  const apiKey = resolveApiKey(provider, 'ROUTER');

  return {
    provider,
    apiKey,
    modelRouter: taskConfigs.ROUTER.model,
    modelResolver: taskConfigs.RESOLVER.model,
    modelCritic: taskConfigs.CRITIC.model,
    timeoutMs,
    maxOutputTokens,
    temperature,
    enableFallback: process.env.AI_ENABLE_FALLBACK !== 'false',
    taskConfigs,
  };
}
