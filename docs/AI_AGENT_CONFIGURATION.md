# AI Agent Configuration

Autonomous CSA runs a persisted Router, Retriever, Resolver, and Critic workflow. Router, Resolver, and Critic can each invoke a separately configured model provider; Retriever remains a tenant-scoped database tool so model output cannot fabricate knowledge records.

## Execution Modes

| Mode | Purpose | API key required |
| --- | --- | --- |
| `deterministic` | Reproducible fallback that bypasses model calls | No |
| `simulated` | Exercises structured Router/Resolver/Critic calls, validation, usage accounting, and evaluation without network spend | No |
| `openai` | Sends the configured task to the OpenAI provider adapter | Yes |
| `anthropic` | Sends the configured task to the Anthropic provider adapter | Yes |

Set one provider for all model-backed stages:

```dotenv
AI_PROVIDER=openai
OPENAI_API_KEY=replace-in-secret-manager
AI_MODEL_ROUTER=gpt-4o-mini
AI_MODEL_RESOLVER=gpt-4o-mini
AI_MODEL_CRITIC=gpt-4o-mini
AI_ENABLE_FALLBACK=true
```

Or route stages independently:

```dotenv
AI_PROVIDER=simulated

AI_ROUTER_PROVIDER=openai
AI_ROUTER_API_KEY=replace-in-secret-manager
AI_MODEL_ROUTER=gpt-4o-mini
AI_ROUTER_TIMEOUT_MS=10000
AI_ROUTER_MAX_OUTPUT_TOKENS=300
AI_ROUTER_TEMPERATURE=0

AI_RESOLVER_PROVIDER=anthropic
AI_RESOLVER_API_KEY=replace-in-secret-manager
AI_MODEL_RESOLVER=claude-3-5-haiku-20241022
AI_RESOLVER_TIMEOUT_MS=30000
AI_RESOLVER_MAX_OUTPUT_TOKENS=700
AI_RESOLVER_TEMPERATURE=0.2

AI_CRITIC_PROVIDER=simulated
AI_CRITIC_TIMEOUT_MS=10000
AI_CRITIC_MAX_OUTPUT_TOKENS=300
AI_CRITIC_TEMPERATURE=0
```

Task-specific settings override the global settings. API key resolution is:

1. `AI_<TASK>_API_KEY`
2. `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`, based on provider
3. backward-compatible `AI_API_KEY`

Secrets are not written to agent steps, events, metrics, or evaluation output.

## Runtime Behavior

For each model-backed stage, the worker:

1. selects the task provider, model, timeout, token budget, and temperature;
2. records an `LLM_CALL_STARTED` event;
3. validates the provider response against the stage contract;
4. records provider/model usage, latency, token counts, estimated cost, and finish reason;
5. persists the validated agent output and non-secret metadata;
6. falls back to the deterministic stage when enabled and a live call fails.

Knowledge retrieval remains deterministic and organization-scoped. Resolver receives retrieved article snippets and IDs; Critic checks the proposed response before guardrails and approval policy run.

## Synthetic Evaluation

Run:

```powershell
pnpm.cmd ai:evaluate
```

The command defaults to `AI_PROVIDER=simulated`, executes six synthetic support scenarios, makes 18 structured calls, and writes:

```text
run-output/ai-agent-evaluation.json
```

The report measures schema validation, routing, critic decisions, knowledge citation behavior, token estimates, and provider/model selection. It is intentionally labeled as synthetic evidence, not production performance or a live-provider SLA.

