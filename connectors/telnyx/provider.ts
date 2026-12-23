import { defineProvider, presets } from "@shared/core";

/**
 * Telnyx (telnyx.com): Web Search, the agent-tools search API on the
 * Telnyx platform (https://developers.telnyx.com/docs/web-search),
 * OpenAI-compatible embeddings, and text-to-speech
 * (https://developers.telnyx.com/docs/voice/tts), over
 * `https://api.telnyx.com/v2` with `Authorization: Bearer <key>`. A
 * standard Telnyx API key works for all three; no separate product key.
 *
 * Rate cards live on each endpoint, all in US dollars: Web Search at the
 * published $5 per 1,000 searches, embeddings per token and
 * text-to-speech per character from the live pricing API. Responses
 * carry no cost receipt, so there is no `usage.consolidate`: the derived
 * fold is the bill.
 *
 * Envelopes: Web Search success bodies wrap the payload in `{data: …}`,
 * which `output.fromResponse` unwraps; text-to-speech answers a bare
 * `{base64_audio}`, which passes through; embeddings overrides the hook
 * because its OpenAI body has a top-level `data` ARRAY. Errors come in
 * TWO shapes: the API gateway (auth failures) and the TTS service
 * answer with the JSON:API `{errors: [{code, title, detail}]}` list,
 * and the search
 * service answers everything else (400 validation, 502 upstream provider
 * error, 504 provider timeout) with `{error: {message, details?}}`.
 * `output.fromError` reads both.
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
            "turns short text into speech with Telnyx Ultra, Inworld, or " +
            "xAI voices, priced per character by voice family and " +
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
        /** THE credit system (design D26): Telnyx prices Web Search,
         *  contents, research, embeddings, and text-to-speech in US dollars, so the pool IS dollars (the exa
         *  posture). */
        credits: { default: { label: "US dollars" } },
    },
    output: {
        /** A `{data: {...}}` body (Web Search) hands the agent the
         *  payload itself. A body without `data` (text-to-speech's
         *  `{base64_audio}`) passes through untouched. */
        fromResponse: ({ data, utils }) => {
            const inner = utils.json.optionalGet(data.output, "$.data");
            return inner === undefined ? data.output : inner;
        },
        /** Gateway `{errors: [{detail, title}]}` first, then the search
         *  service's `{error: {message}}`. Raw body kept under `raw`. */
        fromError: ({ data, utils }) => {
            const detail = utils.json.optionalGet(
                data.output,
                "$.errors[0].detail",
            );
            const title = utils.json.optionalGet(
                data.output,
                "$.errors[0].title",
            );
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const text = [detail, title, message].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string" ? text : "Telnyx error",
                raw: data.output,
            };
        },
    },
});
