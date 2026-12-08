# Platform notes

## API credentials

The gateway can call only platforms that have both a normalized quota record and a locally stored API key. Never ask an agent to retrieve the raw key. The user enters it in the local UI; Windows DPAPI encrypts it at rest.

Default OpenAI-compatible API bases are currently built in only for:

- Alibaba Cloud Model Studio / Bailian: `aliyun-bailian`
- Tencent Cloud TokenHub: compatibility platform ID `tencent-hunyuan`

For other platforms, the user must save the official OpenAI-compatible API Base together with the API key. Do not guess an endpoint.

## Tencent Cloud TokenHub

Models with `trialState=claimable` are display-only. The user must activate a free trial in the official console. Never click free-trial or postpaid activation on the user's behalf. Active free quotas can route normally.

## SiliconFlow

Limited-free models may have null `total` and `remaining` because access is governed by RPM/TPM instead of a decrementing package. Route only records marked free and eligible. Switch before projected RPM/TPM exceeds 90%; a real 429 cools down only that model.

## Browser sessions

Browser login is used to collect quota data, not to make model API calls. If a session expires, all-platform refresh opens one managed browser at a time. The user completes login, MFA, SMS, or CAPTCHA; successful verification and synchronization close the browser automatically.
