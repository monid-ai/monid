import { z } from "zod";

/**
 * `POST /v2/ai/openai/embeddings` request body: the
 * `OpenAIEmbeddingRequest` schema from the Telnyx OpenAPI spec
 * (team-telnyx/openapi spec3.json, commit 129679f8), optionality only
 * (D25). `model` is narrowed to the list `GET
 * /v2/ai/openai/embeddings/models` returned on 2026-12-08. Strict: the
 * service silently ignores unknown keys (checked live 2026-12-08), so a
 * misspelled option would otherwise be dropped without an error.
 */
export const zTelnyxEmbeddingsBody = z.object({
    input: z.union([
        z.string(),
        // An empty array answers 500 (checked live 2026-12-08). The cap
        // of 128 is a size tested live on 2026-12-08 with distinct texts:
        // 128 items of about 280 tokens took 3.5 s on gte-large and
        // multilingual-e5-large, and 128 items of about 800 tokens took
        // 14 s on Qwen3-Embedding-8B, half the 30 s timeout. Batch time
        // grows with items and tokens: 256 long items on Qwen took 25 s
        // and 2048 short items hit a 503 after 60 s.
        z.array(z.string()).min(1).max(128),
    ]).describe(
        "Text to embed: one string, or an array of up to 128 strings " +
            "for a batch. A batch returns one vector per item, in input " +
            "order. Each item must fit the model's context: 512 tokens " +
            "for `thenlper/gte-large` and `intfloat/multilingual-e5-large`.",
    ),
    model: z.enum([
        "thenlper/gte-large",
        "intfloat/multilingual-e5-large",
        "Qwen/Qwen3-Embedding-8B",
    ]).describe(
        "Embedding model. `thenlper/gte-large`: English, 1024 " +
            "dimensions. `intfloat/multilingual-e5-large`: multilingual, " +
            "1024 dimensions. `Qwen/Qwen3-Embedding-8B`: multilingual, " +
            "4096 dimensions by default, the only model that accepts " +
            "`dimensions`.",
    ),
    encoding_format: z.enum(["float", "base64"]).describe(
        "`float` (the service default) returns each vector as an array " +
            "of numbers; `base64` returns it as a base64 string of " +
            "little-endian float32 values.",
    ).optional(),
    dimensions: z.number().int().min(1).max(4096).describe(
        "Output vector length, 1 to 4096. Only `Qwen/Qwen3-Embedding-8B` " +
            "accepts it; the other models fail with a 500.",
    ).optional(),
    user: z.string().describe(
        "Your identifier for the end user, for monitoring and abuse " +
            "detection.",
    ).optional(),
}).strict();
