import { ILlmProvider } from './llm-provider.interface';
import {
  LLMProviderName,
  LLMStructuredResponse,
} from './llm.types';
import { OpenAIProvider } from './openai.provider';
import { AnthropicProvider } from './anthropic.provider';
import { SimulatedProvider } from './simulated.provider';

class DeterministicProvider implements ILlmProvider {
  readonly providerName = 'deterministic';

  generateStructured<T>(): Promise<LLMStructuredResponse<T>> {
    return Promise.reject(
      new Error('DeterministicProvider does not generate LLM responses'),
    );
  }
}

export function createLlmProvider(config: {
  provider: LLMProviderName;
  apiKey: string | null;
}): ILlmProvider {
  switch (config.provider) {
    case 'openai':
      return new OpenAIProvider(config.apiKey ?? '');
    case 'anthropic':
      return new AnthropicProvider(config.apiKey ?? '');
    case 'simulated':
      return new SimulatedProvider();
    case 'deterministic':
    default:
      return new DeterministicProvider();
  }
}
