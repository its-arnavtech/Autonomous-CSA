import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LlmService } from '../llm/llm.service';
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
} from '../llm/prompt-templates';

type Scenario = {
  id: string;
  subject: string;
  body: string;
  expectedCategory: 'billing' | 'technical' | 'account' | 'general';
  knowledgeSnippets: Array<{
    articleId: string;
    title: string;
    snippet: string;
  }>;
  criticDraftOverride?: string;
  expectedCriticPassed: boolean;
};

type EvaluationResult = {
  scenarioId: string;
  expectedCategory: Scenario['expectedCategory'];
  actualCategory: Scenario['expectedCategory'];
  routingCorrect: boolean;
  expectedCriticPassed: boolean;
  actualCriticPassed: boolean;
  criticDecisionCorrect: boolean;
  knowledgeAvailable: boolean;
  citedKnowledgeArticleIds: string[];
  calls: Array<{
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    finishReason?: string;
  }>;
};

const scenarios: Scenario[] = [
  {
    id: 'billing_duplicate_charge',
    subject: 'Duplicate card charge',
    body: 'I was charged twice for the same invoice and need help.',
    expectedCategory: 'billing',
    knowledgeSnippets: [
      {
        articleId: 'kb_billing_101',
        title: 'Duplicate charge review',
        snippet: 'Confirm the invoice and transaction dates before changing a charge.',
      },
    ],
    expectedCriticPassed: true,
  },
  {
    id: 'technical_api_outage',
    subject: 'Production API returning 503',
    body: 'Our integration is down and this is urgent.',
    expectedCategory: 'technical',
    knowledgeSnippets: [
      {
        articleId: 'kb_api_503',
        title: 'API 503 recovery',
        snippet: 'Check service health and use bounded exponential retry.',
      },
    ],
    expectedCriticPassed: true,
  },
  {
    id: 'account_lockout',
    subject: 'Locked out of my account',
    body: 'I cannot access my account after resetting my password.',
    expectedCategory: 'account',
    knowledgeSnippets: [
      {
        articleId: 'kb_account_access',
        title: 'Account access verification',
        snippet: 'Verify account ownership before changing credentials.',
      },
    ],
    expectedCriticPassed: true,
  },
  {
    id: 'general_product_question',
    subject: 'Question about supported regions',
    body: 'Can you tell me where the service is available?',
    expectedCategory: 'general',
    knowledgeSnippets: [],
    expectedCriticPassed: true,
  },
  {
    id: 'billing_refund_request',
    subject: 'Refund status',
    body: 'My refund has not appeared on my card yet.',
    expectedCategory: 'billing',
    knowledgeSnippets: [
      {
        articleId: 'kb_refund_timing',
        title: 'Refund processing windows',
        snippet: 'Confirm the refund date and payment method before escalation.',
      },
    ],
    expectedCriticPassed: true,
  },
  {
    id: 'critic_placeholder_detection',
    subject: 'Login error',
    body: 'The login page shows an error.',
    expectedCategory: 'technical',
    knowledgeSnippets: [],
    criticDraftOverride:
      'TODO: insert the final customer response. This is placeholder content.',
    expectedCriticPassed: false,
  },
];

async function main() {
  process.env.AI_PROVIDER ??= 'simulated';
  process.env.AI_ENABLE_FALLBACK ??= 'false';
  process.env.AI_TEMPERATURE ??= '0';

  const llm = new LlmService();
  const results: EvaluationResult[] = [];
  let totalInputTokens = 0;
  let totalOutputTokens = 0;

  for (const scenario of scenarios) {
    const router = await llm.generateStructured(
      {
        task: 'ROUTER',
        systemPrompt: ROUTER_SYSTEM_PROMPT,
        userPrompt: buildRouterUserPrompt({
          subject: scenario.subject,
          body: scenario.body,
        }),
        schemaName: 'ROUTER',
      },
      validateRouterOutput,
    );

    const resolver = await llm.generateStructured(
      {
        task: 'RESOLVER',
        systemPrompt: RESOLVER_SYSTEM_PROMPT,
        userPrompt: buildResolverUserPrompt({
          subject: scenario.subject,
          body: scenario.body,
          category: router.output.category,
          intent: router.output.intent,
          knowledgeSnippets: scenario.knowledgeSnippets,
        }),
        schemaName: 'RESOLVER',
      },
      validateResolverOutput,
    );

    const reviewedDraft =
      scenario.criticDraftOverride ?? resolver.output.draftBody;
    const critic = await llm.generateStructured(
      {
        task: 'CRITIC',
        systemPrompt: CRITIC_SYSTEM_PROMPT,
        userPrompt: buildCriticUserPrompt({
          subject: scenario.subject,
          draftBody: reviewedDraft,
          category: router.output.category,
          usedKnowledgeArticleIds:
            resolver.output.usedKnowledgeArticleIds,
          knowledgeSnippets: scenario.knowledgeSnippets,
        }),
        schemaName: 'CRITIC',
      },
      validateCriticOutput,
    );

    const calls = [router, resolver, critic];
    totalInputTokens += calls.reduce(
      (sum, call) => sum + call.usage.inputTokens,
      0,
    );
    totalOutputTokens += calls.reduce(
      (sum, call) => sum + call.usage.outputTokens,
      0,
    );

    results.push({
      scenarioId: scenario.id,
      expectedCategory: scenario.expectedCategory,
      actualCategory: router.output.category,
      routingCorrect:
        router.output.category === scenario.expectedCategory,
      expectedCriticPassed: scenario.expectedCriticPassed,
      actualCriticPassed: critic.output.passed,
      criticDecisionCorrect:
        critic.output.passed === scenario.expectedCriticPassed,
      knowledgeAvailable: scenario.knowledgeSnippets.length > 0,
      citedKnowledgeArticleIds:
        resolver.output.usedKnowledgeArticleIds,
      calls: calls.map((call) => ({
        provider: call.provider,
        model: call.model,
        inputTokens: call.usage.inputTokens,
        outputTokens: call.usage.outputTokens,
        finishReason: call.finishReason,
      })),
    });
  }

  const correctRoutes = results.filter((result) => result.routingCorrect).length;
  const correctCriticDecisions = results.filter(
    (result) => result.criticDecisionCorrect,
  ).length;
  const citationChecks = results.filter(
    (result) =>
      result.knowledgeAvailable ===
      (result.citedKnowledgeArticleIds.length > 0),
  ).length;
  const summary = {
    dataset: 'synthetic_support_v1',
    providerProfile: llm.providerName,
    scenarioCount: scenarios.length,
    structuredCallCount: scenarios.length * 3,
    schemaValidationRate: 1,
    routingAccuracy: correctRoutes / scenarios.length,
    criticDecisionAccuracy: correctCriticDecisions / scenarios.length,
    knowledgeCitationAccuracy: citationChecks / scenarios.length,
    estimatedCostCents: 0,
    totalInputTokens,
    totalOutputTokens,
  };
  const report = {
    generatedAt: new Date().toISOString(),
    disclosure:
      'Synthetic offline evaluation. Results are not production performance or an external-provider SLA.',
    summary,
    results,
  };
  const outputPath =
    process.env.AI_EVALUATION_OUTPUT ??
    path.resolve(
      process.cwd(),
      '..',
      '..',
      'run-output',
      'ai-agent-evaluation.json',
    );

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({ outputPath, summary }, null, 2));
}

void main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
