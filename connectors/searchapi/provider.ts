import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * SearchApi (searchapi.io): real-time search engine results as JSON. One
 * `GET https://www.searchapi.io/api/v1/search` for every engine, chosen by
 * the `engine` query parameter; each endpoint here pins its engine in
 * `input.toRequest`, so callers never send it. Auth is
 * `Authorization: Bearer <key>` (the vendor also accepts `api_key` in the
 * query string; the header keeps the key out of URLs).
 *
 * Rate card (https://www.searchapi.io/pricing, verified 2026-12-16): every
 * engine costs 1 search per request, from $4 per 1,000 on the smallest
 * plan to $1.80 per 1,000 on larger ones. Only successful requests are
 * billed: a non-2xx (bad key, invalid parameter, out of searches, engine
 * error) draws nothing. A 200 whose engine found nothing carries an
 * `error` string in place of the results and IS billed by the vendor, so
 * the flat PER_CALL here bills it too. Responses carry no usage meter, so
 * there is no `consolidate`: the derived fold is the bill.
 *
 * Vendor errors are `{error: "..."}`; `output.fromError` passes that text
 * through as the message.
 */
export default defineProvider({
    name: "searchapi",
    meta: {
        displayName: "SearchApi",
        summary: "Real-time Google, Bing, YouTube, Amazon and Instagram " +
            "results as JSON: 1 search per call.",
        description: "SearchApi returns live search engine results as " +
            "structured JSON. This connector covers Google (Search with " +
            "the AI Overview, AI Mode, News, Maps, Maps reviews, Local, " +
            "Shopping, Scholar, Trends and the Ads Transparency Center), " +
            "Bing, YouTube (search, video details and transcripts), " +
            "Amazon search and Instagram profiles. Every result is " +
            "fetched live at call time, with location targeting down to " +
            "a city or coordinates. Each call costs one search; failed " +
            "requests are free. New accounts get 100 free searches at " +
            "https://www.searchapi.io.",
        homepageUrl: "https://www.searchapi.io",
        docsUrl: "https://www.searchapi.io/docs/google",
        categories: ["web-search"],
        notes: [
            "1 SearchApi search per successful call. A non-2xx response " +
            "is not billed; a 200 whose engine found nothing (an `error` " +
            "string instead of results) is billed by the vendor and here.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.searchapi.io/api/v1" },
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    usage: {
        /** THE credit system (design D26): SearchApi meters in searches,
         *  1 per request on every engine. */
        credits: { default: { label: "SearchApi searches" } },
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "searches",
            consumes: { credit: "default", amount: 1 },
        },
    },
    output: {
        /** SearchApi error envelopes are `{error: "..."}`. */
        fromError: ({ data, utils }) => {
            const error = utils.json.optionalGet(data.output, "$.error");
            const message = utils.json.optionalGet(data.output, "$.message");
            const text = [error, message].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string" ? text : "SearchApi error",
                raw: data.output,
            };
        },
    },
});
