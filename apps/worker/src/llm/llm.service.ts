import { Injectable } from '@nestjs/common';
import { ILlmProvider } from './llm-provider.interface';
import { createLlmProvider } from './llm-provider.factory';
import { loadLlmConfig } from './llm-config';
import {
  LLMConfig,
  LLMRequest,
  LLMStructuredResponse,
  LLMTask,
} from './llm.types';

@Injectable()
export class LlmService {
  readonly config: LLMConfig;
  private readonly providers: Record<LLMTask, ILlmProvider>;

  constructor() {
    this.config = loadLlmConfig();
    this.providers = {
      ROUTER: createLlmProvider(this.config.taskConfigs.ROUTER),
      RESOLVER: createLlmProvider(this.config.taskConfigs.RESOLVER),
      CRITIC: createLlmProvider(this.config.taskConfigs.CRITIC),
    };
  }

  isEnabled(task?: LLMTask): boolean {
    if (task) {
      return this.config.taskConfigs[task].provider !== 'deterministic';
    }
    return Object.values(this.config.taskConfigs).some(
      (taskConfig) => taskConfig.provider !== 'deterministic',
    );
  }

  isFallbackEnabled(): boolean {
    return this.config.enableFallback;
  }

  get providerName(): string {
    const providers = new Set(
      Object.values(this.config.taskConfigs).map(
        (taskConfig) => taskConfig.provider,
      ),
    );
    return providers.size === 1 ? [...providers][0] : 'mixed';
  }

  getProviderNameForTask(task: LLMTask): string {
    return this.config.taskConfigs[task].provider;
  }

  getModelForTask(task: LLMTask): string {
    return this.config.taskConfigs[task].model;
  }

  generateStructured<T>(
    request: Omit<
      LLMRequest,
      'model' | 'timeoutMs' | 'maxOutputTokens' | 'temperature'
    >,
    validate: (raw: unknown) => T,
  ): Promise<LLMStructuredResponse<T>> {
    const taskConfig = this.config.taskConfigs[request.task];
    const fullRequest: LLMRequest = {
      ...request,
      model: taskConfig.model,
      timeoutMs: taskConfig.timeoutMs,
      maxOutputTokens: taskConfig.maxOutputTokens,
      temperature: taskConfig.temperature,
    };
    return this.providers[request.task].generateStructured<T>(
      fullRequest,
      validate,
    );
  }
}
