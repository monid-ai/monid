import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zTelnyxEmbeddingsBody } from "./schema/inputs.ts";

/**
 * Telnyx /ai/openai/embeddings: OpenAI-compatible text embeddings. Every
 * public model bills at the same per-token rate, so one leaf PER_UNIT
 * line metered in input tokens, settled from the response's
 * `usage.total_tokens`.
 */
export default defineEndpoint({
    meta: {
        displayName: "Telnyx Embeddings",
        summary: "Text to embedding vectors in the OpenAI format; three " +
            "models, billed per input token.",
        description: "Turn text into embedding vectors for semantic " +
            "search, retrieval, clustering, and deduplication. Send one " +
            "string or an array of strings in `input`; an array returns " +
            "one vector per item in input order, so batch your texts into " +
            "one call. Pick `model` by language and size: " +
            "`thenlper/gte-large` for English (1024 dimensions), " +
            "`intfloat/multilingual-e5-large` for multilingual text (1024 " +
            "dimensions), or `Qwen/Qwen3-Embedding-8B` for multilingual " +
            "text at 4096 dimensions, which `dimensions` can shorten. The " +
            "response is the OpenAI embeddings shape: `data[].embedding` " +
            "with its `index`, plus `model` and `usage.total_tokens`. " +
            "Vectors from different models are not comparable, so embed a " +
            "corpus and its queries with the same model. Embeds text " +
            "only; it does not store vectors or search them.",
        docsUrl:
            "https://developers.telnyx.com/api-reference/openai-embeddings/create-embeddings",
        categories: ["embeddings"],
        notes: [
            "`dimensions` works only with `Qwen/Qwen3-Embedding-8B`; the " +
            "other two models answer it with a 500 and bill nothing.",
            "An item longer than 512 tokens fails the whole request with " +
            "a 400 on `thenlper/gte-large` and " +
            "`intfloat/multilingual-e5-large`; chunk long documents " +
            "first, or use `Qwen/Qwen3-Embedding-8B`.",
            "Batch time grows with item count and length: 128 items of " +
            "about 800 tokens take around 15 s on " +
            "`Qwen/Qwen3-Embedding-8B`, so split very large jobs across " +
            "calls.",
        ],
    },
    request: { method: "POST", path: "/ai/openai/embeddings" },
    input: { schema: { body: zTelnyxEmbeddingsBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.TOKEN,
            label: "tokens",
            description: "input tokens the request consumed " +
                "(usage.total_tokens)",
            // $0.0001 per 1,000 tokens, linear: the "Inference API -
            // Large Embedding Model Usage - charge is per 1K tokens." row
            // of https://api.telnyx.com/v2/pricing/products/embeddings-api
            // (read 2026-12-08), applied to all three public models.
            consumes: { credit: "default", amount: 0.0000001 },
        },
        /** Tokens deduced from TEXT LENGTH as the UTF-8 byte count of the
         *  input strings, the Octen basis: every ordinary token consumes
         *  at least one input byte, so the byte count bounds the text's
         *  tokens and the settle trues DOWN from it. These tokenizers
         *  also add up to two special tokens per item (start and end
         *  markers) plus one leading word marker that consumes no byte,
         *  so each item adds 3. An empty string bills 2 tokens, so bytes
         *  alone would undercount. Checked live 2026-12-08 against all
         *  three models on 24 inputs (ASCII, CJK, emoji, combining marks,
         *  punctuation runs): tokens never exceeded bytes + 3. Byte
         *  width per code point is plain arithmetic (TextEncoder is not
         *  a whitelisted global in closed-term fns). */
        estimate: ({ data }) => {
            const input = data.input.body.input;
            const texts = typeof input === "string" ? [input] : input;
            let tokens = 0;
            for (const text of texts) {
                tokens += 3;
                for (const ch of text) {
                    const cp = ch.codePointAt(0) ?? 0;
                    tokens += cp <= 0x7f
                        ? 1
                        : cp <= 0x7ff
                        ? 2
                        : cp <= 0xffff
                        ? 3
                        : 4;
                }
            }
            return { counts: { TOKEN: tokens } };
        },
        /** Strict: a 200 without the meter fails loud rather than
         *  settling an embedding job at zero. */
        evidence: ({ data, utils }) => ({
            counts: {
                TOKEN: utils.json.num(data.output, "$.usage.total_tokens"),
            },
        }),
    },
    output: {
        /** The body is the OpenAI embeddings shape, `{object, model,
         *  data: [...], usage}`, with no `{data: …}` envelope. The
         *  provider's unwrap would mistake the top-level `data` ARRAY of
         *  vectors for one and drop `model` and `usage`, so hand the
         *  agent the whole body. */
        fromResponse: ({ data }) => data.output,
    },
});
