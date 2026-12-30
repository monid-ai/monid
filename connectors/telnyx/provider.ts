import { defineProvider, presets } from "@shared/core";

/**
 * Telnyx (telnyx.com): APIs on the Telnyx platform, over
 * `https://api.telnyx.com/v2` with `Authorization: Bearer <key>`. One
 * standard Telnyx API key covers every endpoint here. Fax also needs a
 * sender, so it declares its own credentials.
 *
 * Rate cards live on each endpoint, in US dollars, from the live pricing
 * API. Responses carry no cost receipt, so the provider has no
 * `usage.consolidate` and the derived fold is the bill. Fax is the
 * exception: its poll reads the cost from Telnyx's detail records.
 *
 * Envelopes: `output.fromResponse` unwraps a `{data: …}` body and passes
 * anything else through; embeddings overrides it because its OpenAI body
 * has a top-level `data` ARRAY. Telnyx errors come in several shapes,
 * all read by `output.fromError`: the JSON:API
 * `{errors: [{code, title, detail}]}` list, a field map
 * `{errors: {field: [message]}}`, `{detail: [{loc, msg, type}]}` on
 * request validation, and `{error: {message}}`.
 */
export default defineProvider({
    name: "telnyx",
    meta: {
        displayName: "Telnyx",
        summary: "OpenAI-compatible text embeddings and fax sending, " +
            "billed on a Telnyx account.",
        description: "Telnyx Embeddings turns text into vectors with an " +
            "OpenAI-compatible endpoint on a standard Telnyx API key: " +
            "an English model and two multilingual ones, billed per " +
            "token. Telnyx Fax sends a document to a US or Canadian fax " +
            "number, billed per page plus call time.",
        homepageUrl: "https://telnyx.com",
        docsUrl: "https://developers.telnyx.com",
        categories: ["embeddings", "fax"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.telnyx.com/v2" },
    timeouts: { requestMs: 30_000, runMs: 30_000 },
    usage: {
        /** THE credit system (design D26): Telnyx prices in US dollars,
         *  so the pool IS dollars (the exa posture). */
        credits: { default: { label: "US dollars" } },
    },
    output: {
        /** A `{data: {...}}` body hands the agent the payload itself. A
         *  body without `data` passes through untouched. */
        fromResponse: ({ data, utils }) => {
            const inner = utils.json.optionalGet(data.output, "$.data");
            return inner === undefined ? data.output : inner;
        },
        /** `errors[0]` first, then a field map under `errors`, then the
         *  validator's `detail[0].msg`, then `error.message`. Raw body kept
         *  under `raw`. */
        fromError: ({ data, utils }) => {
            const get = (path: string) =>
                utils.json.optionalGet(data.output, path);
            const fields = get("$.errors");
            const field = fields !== null && typeof fields === "object" &&
                    !Array.isArray(fields)
                ? Object.entries(fields)[0]
                : undefined;
            const reason = Array.isArray(field?.[1]) ? field[1][0] : undefined;
            const text = [
                get("$.errors[0].detail"),
                get("$.errors[0].title"),
                typeof reason === "string" ? `${field?.[0]}: ${reason}` : "",
                get("$.detail[0].msg"),
                get("$.error.message"),
            ].find((v) => typeof v === "string" && v !== "");
            return {
                message: typeof text === "string" ? text : "Telnyx error",
                raw: data.output,
            };
        },
    },
});
