# Qufas AI

Qufas provides five chat models, three image models and four video models
through one API key. Each endpoint selects a single model. Configure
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
| `qufas#v1/chat/deepseek-v4.1-flash-1017` | Text, tools, optional thinking              |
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
via `tool_call_id`.

Include a positive `max_tokens` budget for reasoning and the final answer. The
caller executes function calls. Qwen4-Max allows 131072 tokens in standard mode
and 262144 with thinking. Qwen3.8-Flash accepts user content parts with
`image_url.url` and `video_url.url`.

For image editing, supply `image` as one or more HTTPS URLs or data URIs. Set
`response_format` to `url` or `b64_json`. Size accepts auto or width x height
without spaces, with area 512² to 2048² and maximum aspect ratio 8:1. Agent
enhancement is text-only. Videos use `media` entries with a type and public
HTTPS URL. Use `duration: -1` for automatic duration. HappyWan edit requires a
reference video, adaptive ratio and automatic duration. Extension requires only
video references with adaptive ratio. For HappyWan Prime HDR set
`resolution: "4K"`, `dynamic_range: "hdr"` and MP4. Use UHD or DCI only in 4K
mode. A pending job is polled under its original ID. Retry transient lookups
with the existing run state. A new run ID may create a second charge. Submitted
jobs cannot be cancelled here. Download result URLs promptly.

## Metering

The rate cards use Qufas USD prices checked on 2026-12-16. The ten models
documented under Bailian return `cost_usd`. This receipt takes precedence over
the derived price. The connector splits cached and uncached input, counts actual
output images by tier and uses delivered video seconds, resolution and served
model. Monid rounds fractional per-unit counts up when estimating the derived
amount.

When a chat response has no inline debit, the connector looks up the generation
by the response request ID. For DeepSeek Flash 1017, the matched USD receipt is
required to settle. The peak reserve and the time-band calculation only serve as
estimates and cross-checks. A missing confirmed receipt requires reconciliation
under the original request ID. Other chat models can use fixed token rates when
the receipt lookup is unavailable. Visual prompt estimates exclude media tokens.

## Offline testing

Run `deno task test connectors/qufas` from the repository root. No key or
network access is needed. The synthetic cases exercise validation, interrupted
polls, mismatched receipts and pricing edge cases. The twelve fixture cases
exercise the compiled endpoints against one test exchange per model.

The provider fixtures are adapted from Qufas test runs on 2026-12-16. Request
bodies are reconstructed from the test inputs with the transport defaults
applied. They retain the test prompts and metering fields. Job and tool IDs,
timestamps, URLs and media are removed or replaced. The stream is condensed to
content, finish reason, usage and the terminal marker. Repeated pending polls
are omitted. The test adapter restores a placeholder request ID for receipt
lookups and the SSE content type without retaining real headers. The media
placeholders are for transport tests only.
