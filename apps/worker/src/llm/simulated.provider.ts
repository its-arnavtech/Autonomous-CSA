import { ILlmProvider } from './llm-provider.interface';
import { LLMRequest, LLMStructuredResponse } from './llm.types';

function approximateTokens(value: string) {
  return Math.max(1, Math.ceil(value.length / 4));
}

function sentenceCount(value: string) {
  return value
    .split(/[.!?]+/)
    .map((part) => part.trim())
    .filter(Boolean).length;
}

function routeTicket(prompt: string) {
  const text = prompt.toLowerCase();
  let category: 'billing' | 'technical' | 'account' | 'general' = 'general';

  if (/(billing|invoice|payment|card|charge|refund)/.test(text)) {
    category = 'billing';
  } else if (/(api|bug|error|503|timeout|not working|integration)/.test(text)) {
    category = 'technical';
  } else if (/(login|password|locked|account|access)/.test(text)) {
    category = 'account';
  }

  const urgency = /(urgent|asap|immediately|locked out|production|down)/.test(
    text,
  )
    ? 'high'
    : category === 'general'
      ? 'low'
      : 'normal';

  return {
    category,
    intent: `assist_${category}_request`,
    urgency,
    confidence: category === 'general' ? 0.78 : 0.94,
    notes: `Simulated router classified the request as ${category}.`,
  };
}

function resolveTicket(prompt: string) {
  const categoryMatch = prompt.match(/^Category:\s*(.+)$/m);
  const category = categoryMatch?.[1]?.trim().toLowerCase() ?? 'general';
  const articleIds = Array.from(prompt.matchAll(/^\[([^\]]+)\]\s/mg)).map(
    (match) => match[1],
  );
  const uniqueArticleIds = [...new Set(articleIds)].slice(0, 2);
  const opener =
    category === 'billing'
      ? 'Thanks for contacting us about the billing issue.'
      : category === 'technical'
        ? 'Thanks for reporting the technical issue.'
        : category === 'account'
          ? 'Thanks for contacting us about your account access.'
          : 'Thanks for reaching out to our support team.';
  const evidenceSentence =
    uniqueArticleIds.length > 0
      ? 'I reviewed the relevant support guidance and identified the next verification step.'
      : 'I have documented the details and routed the request for the next verification step.';

  return {
    draftBody: `${opener} ${evidenceSentence} We will confirm the result with you before any account or billing change is made.`,
    resolutionSummary: `Prepared a ${category} response with ${uniqueArticleIds.length} cited knowledge article(s).`,
    confidence: uniqueArticleIds.length > 0 ? 0.93 : 0.82,
    usedKnowledgeArticleIds: uniqueArticleIds,
  };
}

function reviewDraft(prompt: string) {
  const draft =
    prompt.split('Draft Response to Review:\n')[1]?.trim() ?? prompt.trim();
  const issues: string[] = [];

  if (/\b(todo|placeholder|lorem ipsum)\b/i.test(draft)) {
    issues.push('Draft contains placeholder content.');
  }
  if (/\b(internal id|system prompt|api key)\b/i.test(draft)) {
    issues.push('Draft exposes internal system information.');
  }
  if (sentenceCount(draft) < 2) {
    issues.push('Draft must contain at least two complete sentences.');
  }

  const passed = issues.length === 0;
  return {
    passed,
    safetyVerdict: passed ? 'safe' : 'blocked',
    completenessScore: passed ? 0.94 : 0.35,
    issues,
    recommendedAction: passed ? 'approve' : 'revise',
  };
}

export class SimulatedProvider implements ILlmProvider {
  readonly providerName = 'simulated';

  async generateStructured<T>(
    request: LLMRequest,
    validate: (raw: unknown) => T,
  ): Promise<LLMStructuredResponse<T>> {
    const raw =
      request.task === 'ROUTER'
        ? routeTicket(request.userPrompt)
        : request.task === 'RESOLVER'
          ? resolveTicket(request.userPrompt)
          : reviewDraft(request.userPrompt);
    const rawText = JSON.stringify(raw);
    const inputTokens = approximateTokens(
      `${request.systemPrompt}\n${request.userPrompt}`,
    );
    const outputTokens = approximateTokens(rawText);

    return {
      output: validate(raw),
      rawText,
      provider: this.providerName,
      model: request.model,
      usage: {
        inputTokens,
        outputTokens,
        totalTokens: inputTokens + outputTokens,
        estimatedCostMicrounits: 0,
        estimatedCostCents: 0,
      },
      finishReason: 'simulated_stop',
    };
  }
}
