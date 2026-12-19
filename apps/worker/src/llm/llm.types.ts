export type LLMTask = 'ROUTER' | 'RESOLVER' | 'CRITIC';

export type LLMProviderName =
  | 'deterministic'
  | 'simulated'
  | 'openai'
  | 'anthropic';

export type LLMTaskConfig = {
  provider: LLMProviderName;
  apiKey: string | null;
  model: string;
  timeoutMs: number;
  maxOutputTokens: number;
  temperature: number;
};

export type LLMConfig = {
  provider: LLMProviderName;
  apiKey: string | null;
  modelRouter: string;
  modelResolver: string;
  modelCritic: string;
  timeoutMs: number;
  maxOutputTokens: number;
  temperature: number;
  enableFallback: boolean;
  taskConfigs: Record<LLMTask, LLMTaskConfig>;
};

export type LLMUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estimatedCostMicrounits: number | null;
  estimatedCostCents: number | null;
};

export type LLMRequest = {
  task: LLMTask;
  model: string;
  systemPrompt: string;
  userPrompt: string;
  schemaName: string;
  timeoutMs: number;
  maxOutputTokens: number;
  temperature: number;
};

export type LLMStructuredResponse<T> = {
  output: T;
  rawText: string;
  provider: string;
  model: string;
  usage: LLMUsage;
  finishReason?: string;
};

export type AgentLlmMeta = {
  provider: string;
  model?: string;
  usage?: LLMUsage;
  fallbackUsed: boolean;
  finishReason?: string;
};
