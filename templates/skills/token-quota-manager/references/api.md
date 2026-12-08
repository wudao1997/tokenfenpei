# REST API

Base URL: `http://127.0.0.1:43120/api/v1`

## OpenAI-compatible model gateway

Use `http://127.0.0.1:43120/v1` as the provider base URL and an application key (`tm_app_...`) as the Bearer token.

- `GET /v1/models`: list stable virtual models.
- `POST /v1/chat/completions`: OpenAI-compatible chat completion, including streaming.
- Recommended virtual model: `token-auto`.
- Optional explicit virtual models: `token-text`, `token-code`, `token-reasoning`, `token-vision`, and `token-multimodal`.

The response headers `X-Token-Manager-Platform`, `X-Token-Manager-Model`, and `X-Token-Manager-Switch-Count` identify the selected real route without exposing credentials. A 503 `NO_FREE_MODEL` response means the free-only policy stopped safely.

## Management API

- `GET /health`: local service health.
- `GET /overview`: account, model, quota, and paid-protection summary.
  `freeQuotaUsagePercent` is a model-level average over `measuredQuotaModels`; null means no measurable quota. `freeQuotaUnavailable` is not the same as exhausted quota.
- `GET /platforms`: supported platforms, account status, and official console links.
- `GET /platforms/zhipu/login-diagnostic`: sanitized status for the Zhipu SMS endpoint; never includes request bodies or credentials.
- `GET /platforms/:platformId/credentials`: masked credential metadata only.
- `GET/POST /applications`: manage local client applications; a new application key is shown once.
- `GET /quotas/models?platformId=...&category=...&search=...`: normalized quota records and collection completeness.
- `POST /routing/simulate`: free-first routing. Keep `allowPaid` false unless explicitly authorized.
- `POST /routing/resolve`: requires `Authorization: Bearer tm_app_...` and selects a model without executing the provider request.
- `POST /routing/usage`: report one completed model call's input/output tokens to the local RPM/TPM window; requires the application Bearer key.
- `POST /routing/rate-limit`: report a real upstream HTTP 429 and cool down only that platform/model; requires the application Bearer key.
- `GET /logs`: sanitized recent logs.
- `GET /maintenance/temp-files`: safe temporary directories and automatic-cleanup plan.
- `POST /platforms/refresh-all`: start a serial refresh of configured platforms.
- `GET /platforms/refresh-all`: read progress, the current login requirement, and per-platform results.

Platform login and verification are interactive user actions. Do not automate credentials or verification challenges.
No public endpoint exposes raw platform API keys.

TokenHub keeps the compatibility ID `tencent-hunyuan`. A `claimable` record has no usable quota until the user enables it in the official console. SiliconFlow limited-free records can have null token totals because they are governed by RPM/TPM instead of a decrementing package.

The all-platform task opens at most one managed browser at a time. It pauses for interactive verification when a saved session expires and closes the browser after successful verification and synchronization.
