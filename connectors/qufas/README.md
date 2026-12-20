# Qufas AI

Qufas provides six chat models, three image models and four video models through
one API key. Each endpoint selects a single model. Configure
`QUFAS_CREDENTIALS_API_KEY` (alias `QUFAS_API_KEY`) in the host environment. The
key must have model access and prepaid credit. Keep it out of request bodies and
fixtures.

[API documentation](https://qufas.ai/docs/api-reference) ·
[Model pricing](https://qufas.ai/models) ·
[Media and chat parameters](https://qufas.ai/docs/bailian)

## Endpoints

| Endpoint                                 | Supported input                             |
| ---------------------------------------- | ------------------------------------------- |
| `qufas#v1/chat/qwen4-max`                | Text, optional thinking                     |
| `qufas#v1/chat/qwen3.8-flash`            | Text, image and video URLs, tools           |
| `qufas#v1/chat/glm-5.3`                  | Text, tools, always-on thinking             |
| `qufas#v1/chat/deepseek-v4-pro`          | Text, tools, optional thinking              |
| `qufas#v1/chat/deepseek-v4.1-flash-1017` | Text, images, tools, optional thinking      |
| `qufas#v1/chat/deepseek-v4.1-flash-1214` | Text, images, tools, optional thinking      |
| `qufas#v1/image/qwen-image-3.0`          | Prompt and up to three reference images     |
| `qufas#v1/image/qwen-image-3.0-pro`      | Same inputs with tiered output pricing      |
| `qufas#v1/image/qwen-image-2.1-turbo`    | Prompt and up to ten reference images       |
| `qufas#v1/video/wan3.0-video`            | Prompt, frames or references, 2–30 seconds  |
| `qufas#v1/video/wan3.0-video-prime`      | Same options with Standard fallback         |
| `qufas#v1/video/happywan`                | Generation, edit or extension, 2–45 seconds |
| `qufas#v1/video/happywan-prime`          | Same options plus 4K and HDR                |

## Examples

These estimates run offline after dependencies have been cached. Replacing
`engine:estimate` with `engine:run` sends a billable request.

```sh
deno task engine:estimate 'qufas#v1/chat/qwen4-max' --body '{"messages":[{"role":"user","content":"What is a solar eclipse?"}],"max_tokens":256,"enable_thinking":false}'
deno task engine:estimate 'qufas#v1/image/qwen-image-3.0-pro' --body '{"prompt":"Watercolor of a lighthouse at dusk","size":"2048x2048","n":1}'
deno task engine:estimate 'qufas#v1/video/happywan' --body '{"prompt":"A sailboat crosses a quiet bay","resolution":"720P","duration":5}'
```

Set `stream: true` for Server-Sent Events or omit it for regular JSON. The
sealed hook joins deltas with tool argument fragments and requires a finish
reason, usage and the final DONE event. Monid Engine delivers the completed
message once. Local hosts can render chunks as they arrive using the optional
transport below. Hosted streaming requires the corresponding host callback.

```ts
import { Engine } from "@monid/connector-engine";
import { streamingTransport } from "./connectors/qufas/streaming.ts";

// Supply the sealed endpoint unit from the Monid catalog.
const engine = new Engine({
    transport: streamingTransport((chunk) => {
        // Pass each parsed SSE chunk to your UI. Treat it as provisional.
        render(chunk);
    }),
});
const endpoint = await engine.load(unit);
const result = await endpoint.run({
    body: {
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 256,
        stream: true,
    },
});
```

For Qwen4-Max, use `reasoning_effort` or `thinking_budget` separately.
Qwen3.8-Flash supports a thinking budget, JSON Schema, image and video parts.
DeepSeek V4 Pro accepts high and max effort. GLM requires thinking and supports
`tool_stream` with streaming. Keep tool results paired with the assistant turn
via `tool_call_id`. A tool response may also include its function `name`.
Qwen4-Max, Qwen3.8-Flash, GLM-5.3 and DeepSeek V4 Pro accept either `max_tokens`
or `max_completion_tokens`, never both. Set a limit to control the reservation.
For DeepSeek Flash 1017 and 1214, use `max_tokens` up to 384000. The actual
limit also depends on the account. Both versions accept up to eight user images
per request via HTTPS on the default port or inline PNG, JPEG or WebP (up to 10
MiB total). These endpoints do not accept video. Both Flash versions accept
temperature from 0 through 2 inclusive. Use `thinking` (boolean or an object
with `type` and/or `reasoning_effort`), `enable_thinking`, `reasoning.effort` or
`reasoning_effort`. Avoid conflicting controls. Effort accepts `none`,
`minimal`, `low`, `medium`, `high`, `xhigh` or `max`. The website Chat interface
separately caps each Flash output at 8192 tokens.

```sh
deno task engine:estimate 'qufas#v1/chat/deepseek-v4.1-flash-1214' --body '{"messages":[{"role":"user","content":"Reply only OK."}],"reasoning_effort":"none","max_tokens":64,"stream":true}'
```

The provisional tap skips an event above 1,048,576 decoded UTF-16 code units and
resumes at the next event. The engine still consumes the complete response. Keep
a stable run ID and the original job handle if a run needs recovery.

Allow a positive output budget for reasoning and the final answer. The caller
executes function calls. Qwen4-Max allows 131072 tokens in standard mode and
262144 with thinking. Qwen3.8-Flash accepts user content parts with
`image_url.url` and `video_url.url`.

Use public HTTPS inputs on the default port (explicit 443 is allowed). Video
resolution accepts either case, for example `720p` or `720P`. For Qwen Image
3.0, an explicit size up to 2,250,000 pixels uses the 1K estimate. Larger images
and automatic sizing use the 2K estimate.

For image editing, supply `image` as one or more HTTPS URLs or data URIs. Set
`response_format` to `url` or `b64_json`. Size accepts auto or width x height
without spaces, with area 512² to 2048² and maximum aspect ratio 8:1. Agent
enhancement is text-only. Videos use `media` entries with a type and public
HTTPS URL. Use `duration: -1` for automatic duration. HappyWan edit requires a
reference video, adaptive ratio and automatic duration. Extension requires only
video references with adaptive ratio. HappyWan Standard accepts explicit SDR or
omission. For HappyWan Prime HDR set `resolution: "4K"`, `dynamic_range: "hdr"`
and MP4. Use UHD or DCI only in 4K mode. A pending job is polled under its
original ID. Retry transient lookups with the existing run state. A new run ID
may create a second charge. Submitted jobs cannot be cancelled here. Download
result URLs promptly.

Local `run()` allows two extra read-only poll attempts per run for explicitly
marked transient errors. The same job ID and deadline apply. A longer
Retry-After increases the wait. Direct `poll()` callers still handle failed
ticks. Hosted orchestrators own their retry policy.

## Cache routing and optional output limits

Only Flash 1214 accepts `prompt_cache_key` (nonblank text, up to 256 UTF-16
units) and `x_session_id` (1–256 visible ASCII characters without spaces). The
latter becomes the `X-Session-ID` header on the chat POST only. Use either or
both with JSON or SSE. Keep opaque values stable across related turns and avoid
account data or secrets. Omit both to leave routing to the gateway. Neither hint
ensures a cache hit. Check usage and the matching USD receipt.

### Example input for 1214

```json
{
    "messages": [
        { "role": "user", "content": "Summarize the opening paragraph." }
    ],
    "prompt_cache_key": "document-7",
    "x_session_id": "thread-3",
    "max_tokens": 256,
    "stream": true
}
```

Both Flash models accept zero-argument functions without `parameters` and
assistant tool calls without `content`. When no output cap is supplied, the
estimate allows 384000 output tokens for Flash, 262144 for Qwen4-Max (131072
with thinking disabled), and 8192 for the remaining chat models. The gateway
applies its own limits. Explicit small limits can reduce reserved credit.

## Throttling and duplicate submissions

A generation POST is never automatically repeated. For temporary HTTP 429
errors, check `error.retry_after_seconds` when present and keep the original
request ID. A monthly spending limit and HTTP 402 require a budget or balance
check. For HTTP 409, pending review or an already settled operation, reconcile
the original run before taking further action. A failed lookup is not evidence
that a generation was free.

Read-only recovery uses the original ID. For numeric `Retry-After` seconds the
host waits at least that long or stops if the wait cannot fit. Invalid delays
and monthly limits stop recovery. Flash receipt reads share a 15-second budget.
This includes HTTP 408, 429, 5xx and pending or incomplete HTTP 200 receipts.
The local runner counts recovered polls and their durations, excluding waits.
Direct poll callers and hosted workers control their own scheduling.

The engine rejects both Qwen4-Max output aliases above 131072 in standard mode
and Flash 1214 cache keys longer than 256 UTF-16 units with `INVALID_INPUT`
before estimation or dispatch.

## Metering

The rate cards use Qufas USD prices checked on 2026-12-18. An explicit valid
`cost_usd` takes precedence over the derived price. The connector splits cached
and uncached input, counts actual output images by tier and uses delivered video
seconds, resolution and served model. Monid rounds fractional per-unit counts up
when estimating the derived amount. If a media response omits the cost, the
connector requires valid usage and derives the price. For Qwen Image 3.0, up to
2,250,000 pixels uses the 1K rate. Auto size reserves the larger tier.

When a chat response has no inline debit, the connector looks up the generation
by the response request ID, falling back to the terminal usage event when
headers are unavailable. For both Flash versions, the connector makes at most
three GETs within the original receipt budget. A confirmed USD debit is required
to settle. The peak reserve and the time-band calculation only serve as
estimates and cross-checks. A missing confirmed receipt requires reconciliation
under the original request ID. Other chat models can use fixed token rates when
the receipt lookup is unavailable. Visual prompt estimates exclude media tokens.

## Offline testing

Run `deno task test connectors/qufas` from the repository root. No key or
network access is needed. The synthetic cases exercise validation, interrupted
polls, mismatched receipts and pricing edge cases. The thirteen fixture cases
exercise the compiled endpoints against one test exchange per model.

The provider fixtures are adapted from Qufas test runs on 2026-12-16 and
2026-12-18. Request bodies are reconstructed from the test inputs with the
transport defaults applied. They retain the test prompts and metering fields.
Job and tool IDs, timestamps, URLs and media are removed or replaced. The stream
is condensed to content, finish reason, usage and the terminal marker. Repeated
pending polls are omitted. The test adapter restores a placeholder request ID
for receipt lookups and the SSE content type without retaining real headers. The
media placeholders are for transport tests only.
