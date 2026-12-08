---
name: token-quota-manager
description: Operate the local Chinese-model quota manager and its OpenAI-compatible gateway. Use when QClaw, OpenClaw, Hermes, or another agent must avoid built-in model points, inspect connected platforms and quotas, refresh account data, or automatically route a model call to a same-category free model and then a compatible multimodal fallback.
---

# Token Quota Manager

Use the local service only at `http://127.0.0.1:43120`.

## Default model-call workflow

1. Configure one custom OpenAI-compatible provider in the host agent:
   - Base URL: `http://127.0.0.1:43120/v1`
   - API key: an application key beginning with `tm_app_` generated in the tool's **Application Access** page
   - Model: `token-auto`
2. Keep the conversation on `token-auto`. The gateway, not the host agent, selects the real provider and model for each call.
3. The gateway identifies text, code, reasoning, vision, or multimodal input locally. It tries free models in the same category first.
4. If quota is below the safety reserve, RPM/TPM reaches the 90% projected limit, the provider returns HTTP 429, or the provider explicitly reports quota exhaustion, retry another same-category model automatically.
5. Only after all same-category models are unavailable, use a compatible free multimodal model when the application policy permits it.
6. If no safe free candidate remains, stop and explain the reason. Never silently enter paid usage.

Free-to-free switching is pre-authorized by the application's routing policy and requires no repeated user confirmation. Switching the host agent from its built-in model to the custom `token-auto` model may require one manual selection or one `session_status(model="token-auto")` call if the host exposes that tool.

## Operational workflow

- Query `/api/v1/overview` before reporting health. A null usage percentage means unknown, not zero.
- Query `/api/v1/quotas/models` with `platformId` for platform-specific quotas and preserve original units.
- Start a requested all-platform refresh through `/api/v1/platforms/refresh-all`, then poll it. When it returns `waiting_login`, ask the user to finish the official login/MFA/CAPTCHA window; do not automate credentials.
- Query only masked credential status. Raw platform keys and cookies never leave the local process.
- Use REST or the local MCP tools for status, quotas, logs, refresh, routing diagnosis, and safe maintenance. Read [references/api.md](references/api.md), [references/platforms.md](references/platforms.md), and [references/routing-rules.md](references/routing-rules.md).

## Safety boundaries

- Do not request, reveal, copy, or log platform API keys, application keys, Cookie, Authorization, passwords, SMS codes, MFA, or CAPTCHA values.
- Never activate TokenHub free trials, postpaid billing, subscriptions, or paid models automatically.
- An application's `allowPaid=true` is necessary but not sufficient: the current gateway still stops until a complete price/budget adapter is configured.
- Treat missing quota as unknown. Do not invent balance values.
- Keep the service bound to `127.0.0.1`; do not expose it to a LAN.
- Require explicit confirmation for destructive manual cleanup. Scheduled cleanup is limited to the configured project whitelist.
