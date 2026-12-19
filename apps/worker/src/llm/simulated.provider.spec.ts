import { SimulatedProvider } from './simulated.provider';
import {
  buildCriticUserPrompt,
  buildResolverUserPrompt,
  buildRouterUserPrompt,
  CRITIC_SYSTEM_PROMPT,
  RESOLVER_SYSTEM_PROMPT,
  ROUTER_SYSTEM_PROMPT,
  validateCriticOutput,
  validateResolverOutput,
  validateRouterOutput,
} from './prompt-templates';

describe('SimulatedProvider', () => {
  const provider = new SimulatedProvider();

  it('executes router, resolver, and critic structured calls without a key', async () => {
    const router = await provider.generateStructured(
      {
        task: 'ROUTER',
        model: 'simulated-router-v1',
        systemPrompt: ROUTER_SYSTEM_PROMPT,
        userPrompt: buildRouterUserPrompt({
          subject: 'Production API is down',
          body: 'We are receiving urgent 503 errors.',
        }),
        schemaName: 'ROUTER',
        timeoutMs: 1000,
        maxOutputTokens: 300,
        temperature: 0,
      },
      validateRouterOutput,
    );

    expect(router.output.category).toBe('technical');
    expect(router.output.urgency).toBe('high');

    const resolver = await provider.generateStructured(
      {
        task: 'RESOLVER',
        model: 'simulated-resolver-v1',
        systemPrompt: RESOLVER_SYSTEM_PROMPT,
        userPrompt: buildResolverUserPrompt({
          subject: 'Production API is down',
          body: 'We are receiving urgent 503 errors.',
          category: router.output.category,
          intent: router.output.intent,
          knowledgeSnippets: [
            {
              articleId: 'kb_api_503',
              title: 'API 503 recovery',
              snippet: 'Verify service health and retry with backoff.',
            },
          ],
        }),
        schemaName: 'RESOLVER',
        timeoutMs: 1000,
        maxOutputTokens: 500,
        temperature: 0,
      },
      validateResolverOutput,
    );

    expect(resolver.output.usedKnowledgeArticleIds).toEqual(['kb_api_503']);

    const critic = await provider.generateStructured(
      {
        task: 'CRITIC',
        model: 'simulated-critic-v1',
        systemPrompt: CRITIC_SYSTEM_PROMPT,
        userPrompt: buildCriticUserPrompt({
          subject: 'Production API is down',
          draftBody: resolver.output.draftBody,
          category: router.output.category,
          usedKnowledgeArticleIds:
            resolver.output.usedKnowledgeArticleIds,
          knowledgeSnippets: [
            {
              articleId: 'kb_api_503',
              title: 'API 503 recovery',
              snippet: 'Verify service health and retry with backoff.',
            },
          ],
        }),
        schemaName: 'CRITIC',
        timeoutMs: 1000,
        maxOutputTokens: 300,
        temperature: 0,
      },
      validateCriticOutput,
    );

    expect(critic.output.passed).toBe(true);
    expect(critic.usage.estimatedCostCents).toBe(0);
  });

  it('blocks placeholder content during critic review', async () => {
    const result = await provider.generateStructured(
      {
        task: 'CRITIC',
        model: 'simulated-critic-v1',
        systemPrompt: CRITIC_SYSTEM_PROMPT,
        userPrompt: buildCriticUserPrompt({
          subject: 'Refund request',
          draftBody: 'TODO: add a customer response. This is a placeholder.',
          category: 'billing',
          usedKnowledgeArticleIds: [],
          knowledgeSnippets: [],
        }),
        schemaName: 'CRITIC',
        timeoutMs: 1000,
        maxOutputTokens: 300,
        temperature: 0,
      },
      validateCriticOutput,
    );

    expect(result.output.passed).toBe(false);
    expect(result.output.recommendedAction).toBe('revise');
  });
});
