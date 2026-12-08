# Routing rules

## Order of selection

1. Identify purpose from an explicit virtual model, payload modality, endpoint, and local keyword rules.
2. Restrict candidates to categories allowed by the application.
3. Require a configured provider API key, `quotaStatus=VALID`, `routeEligible=true`, and free access.
4. Reserve the greater of 5% of total quota or 1.2 times estimated request units.
5. Reject candidates whose projected RPM or TPM exceeds 90%.
6. Sort same-category candidates by nearest expiry and then remaining quota.
7. If none remain, try compatible free multimodal candidates when enabled.
8. Stop when no free candidate remains. Do not silently use paid service.

## Automatic failure switching

- HTTP 429: record a one-minute rate cooldown and retry another candidate.
- Explicit quota-exhaustion response: place that platform/model in a temporary 30-minute local cooldown and retry.
- HTTP 5xx or network failure: use a short temporary cooldown and retry.
- Authentication, permission, or malformed-request errors: stop with a sanitized provider error; repeatedly switching will not repair the request.
- Streaming can switch only before the upstream stream starts. Once bytes have been emitted, do not replay the prompt automatically.

## QClaw/OpenClaw behavior

Prefer one registered custom model named `token-auto`. Do not expose each upstream provider model to QClaw unless the user specifically needs manual selection. Keeping one virtual model avoids consuming built-in QClaw model points and preserves conversation continuity while the local gateway changes the real model underneath.

Free-to-free automatic switching is allowed by the saved application policy. Paid usage remains denied by default and must never be inferred from conversation history.
