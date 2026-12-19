# Salesforce Associate Product Manager Intern Alignment

## Product Narrative

Autonomous CSA is an AI-native customer-support platform where model-backed agents and humans collaborate on multi-step business work. It turns an inbound request into a durable sequence of routing, tenant-scoped knowledge retrieval, response generation, self-critique, guardrail evaluation, human approval, and reliable outbound delivery.

That narrative aligns more closely with the role than positioning the repository as a generic full-stack application: the product demonstrates autonomous decision workflows, context-aware collaboration, data architecture, cross-functional product surfaces, and measurable launch readiness.

## Job Description Mapping

| Salesforce signal | Project evidence | Concrete output |
| --- | --- | --- |
| Understand user needs and solve complex, multi-step problems with autonomous agents | Support tickets move through Router, Retriever, Resolver, Critic, guardrails, and approval instead of a single chatbot response | Persisted agent runs, steps, timelines, drafts, approvals, and delivery outcomes |
| Move beyond static features toward context-aware collaborators | Decisions use ticket context, organization settings, tenant-scoped knowledge, confidence, cost, safety, and prior workflow state | Context-aware drafts with knowledge citations and policy-driven escalation |
| AI literacy in LLMs, agents, and data architecture | OpenAI/Anthropic adapters, deterministic fallback, simulated structured calls, task-level provider routing, PostgreSQL source of truth, Redis/BullMQ orchestration | Provider/model configuration matrix plus durable model telemetry |
| Analyze product data to drive success | Operations views and Prometheus metrics expose run status, latency, usage, cost, fallback, retrieval, failure, and delivery data | Auditable dashboards, metrics, failure records, and evaluation JSON |
| Partner with design and engineering to launch features | Next.js operator console supports inbox, ticket timeline, knowledge, channels, settings, approvals, and operations | Human-in-the-loop workflow spanning web, API, worker, database, and provider adapters |
| Thrive under rapid AI release cycles | Per-agent provider/model selection allows Router, Resolver, and Critic to be evaluated or upgraded independently | Task-specific provider, model, timeout, token, and temperature controls |
| Communicate product vision to stakeholders | Architecture, demo, security, operations, release, limitation, and validation documents explain the product and tradeoffs | Demo script, Mermaid diagrams, validation reports, runbooks, and this JD alignment brief |
| Experience with generative or agentic AI APIs | Three structured model calls per support case with validation and fallback; providers can be mixed by stage | OpenAI, Anthropic, simulated, and deterministic provider modes |

## Implemented Enhancement

The AI runtime now supports independent Router, Resolver, and Critic profiles:

- provider: `openai`, `anthropic`, `simulated`, or `deterministic`;
- task-specific API key resolution;
- model, timeout, output-token, and temperature overrides;
- mixed-provider execution within one support workflow;
- no-key simulated structured calls through the same validation and usage path;
- a repeatable synthetic evaluation command and JSON evidence artifact.

The Retriever intentionally remains a tenant-scoped data tool. This prevents the model from inventing knowledge records while still giving Resolver and Critic grounded context.

## Measured Synthetic Output

The July 16, 2026 offline evaluation used six synthetic support scenarios:

| Metric | Result |
| --- | --- |
| Structured Router/Resolver/Critic calls | 18 |
| Schema validation | 100% |
| Routing accuracy | 100% |
| Critic decision accuracy | 100% |
| Knowledge citation accuracy | 100% |
| Estimated provider cost | $0.00 |
| Approximate input/output tokens | 4,033 / 968 |

These results validate the controlled simulated provider and evaluation contracts only. They are not production accuracy, capacity, or external-provider reliability claims.

The wider project also retains 13 database migrations, production image builds, backup/restore verification, and a bounded 20-request mock-channel drill with 0% request errors. After this enhancement, the current automated suites pass 220 tests: 91 API, 98 worker, 7 web, and 24 script-utility tests.

## Remaining Gaps To Discuss Honestly

- Live OpenAI and Anthropic behavior still requires credentials and a budgeted staging evaluation.
- The project has no real Salesforce or Slack integration.
- The evaluation dataset is intentionally small and synthetic; it is not customer research.
- Market and competitor analysis are documented as a product opportunity, not implemented software.
- The system is locally production-validated, not production deployed.

These limitations are useful product-management discussion points: they define the next experiment, launch gate, and customer-discovery work rather than weakening the core technical story.

## XYZ Resume Entry

**Autonomous CSA — AI Product / Software Project**

- Built an auditable multi-tenant autonomous support platform that achieved 100% schema, routing, critic-decision, and knowledge-citation accuracy across 18 structured calls on a 6-case synthetic benchmark, by orchestrating Router/Retriever/Resolver/Critic agents with task-level OpenAI/Anthropic configuration, tenant-scoped retrieval, guardrails, human approvals, BullMQ, PostgreSQL, and Prometheus.
- Improved AI release flexibility by enabling independent provider, model, timeout, token-budget, and temperature controls for 3 model-backed agents, while adding deterministic fallback, zero-cost simulated evaluation, durable cost/latency telemetry, and 220 passing automated tests.

## Shorter One-Line Version

- Built a multi-tenant autonomous support copilot that delivered 100% routing, critique, citation, and schema accuracy across 18 calls in a 6-case synthetic evaluation by combining task-routed OpenAI/Anthropic agents, tenant-scoped RAG, guardrails, human approval, and durable TypeScript/PostgreSQL orchestration.
