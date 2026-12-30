import { defineProvider, presets } from "@shared/core";

/**
 * Telnyx (telnyx.com): APIs on the Telnyx platform, over
 * `https://api.telnyx.com/v2` with `Authorization: Bearer <key>`. One
 * standard Telnyx API key covers every endpoint here.
 *
 * Rate cards live on each endpoint, in US dollars, from the live pricing
 * API. Responses carry no cost receipt, so there is no
 * `usage.consolidate`: the derived fold is the bill.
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
        summary: "Real-time web search, page contents, cited research, " +
            "text embeddings, and text-to-speech, billed on a Telnyx " +
            "account.",
        description: "Telnyx Web Search gives agents live access to the " +
            "web through a standard Telnyx API key: ranked results with " +
            "title, URL, description, and several page snippets per " +
            "result, plus a separate news list when the query surfaces " +
            "news. Filters cover domain allow and block lists, country " +
            "bias, safe search, freshness windows, and live crawling at " +
            "query time. The same API fetches clean content for known " +
            "URLs and runs cited research tasks at three effort levels. " +
            "Telnyx Embeddings turns text into vectors with " +
            "an OpenAI-compatible endpoint, and Telnyx text-to-speech " +
            "turns short text into speech with Telnyx Ultra or Inworld " +
            "voices, priced per character by voice family and " +
            "returned as base64 audio.",
        homepageUrl: "https://telnyx.com",
        docsUrl: "https://developers.telnyx.com",
        categories: [
            "web-search",
            "web-scraping",
            "agents",
            "embeddings",
            "speech",
        ],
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
