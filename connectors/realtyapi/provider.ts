import { defineProvider, presets, Unit, UsageModelKind } from "@shared/core";

/**
 * RealtyAPI (realtyapi.io) — live US home data from Zillow, Realtor.com and
 * Redfin under ONE key. Submitted by the vendor.
 *
 * HOSTS: each source site is its own host, `https://<site>.realtyapi.io`
 * (`zillow.`, `realtor.`, `redfin.`), with the same `x-realtyapi-key`
 * header on all of them. So there is NO provider baseUrl: every endpoint
 * carries its own `request.baseUrl` (the tinyfish shape), and because the
 * three hosts share native paths (`/search/bycoordinates` exists on all
 * three) every endpoint declares its identity as `/<site>/<native path>`
 * (design D22). One public OpenAPI 3.1 spec per host, no key needed:
 * `https://<site>.realtyapi.io/openapi.json`.
 *
 * ANSWERS: every lookup the API completes is HTTP 200, found or not. The
 * body's `message` says which: `200: Success` / `Success` on a hit, a code
 * such as `404: PageNotFound` or `500: GeoParser API (Location not found or
 * supported)` on a miss or a failed upstream read; Redfin's detail and
 * market endpoints say it with `status: "error"` or `status: "404"`
 * instead. Non-2xx is reserved for the key check: 401 `{error}` on
 * Realtor.com and Redfin, 402 `{error}` on Zillow, and a 404 `{error}` for
 * an unknown path.
 *
 * BILLING (design D26): RealtyAPI meters in its OWN request credits — one
 * credit per call on every endpoint here (https://www.realtyapi.io/docs/
 * api-credits); plans and one-time credit packs set the dollar price, so
 * the $/credit conversion is the broker card's one realtyapi row. The
 * credit is taken when the key is checked, before the site is read, so
 * RealtyAPI charges misses too. Monid does not pass that on (the
 * search1api / litescrape posture): the model is PER_UNIT on RESULT, the
 * estimate promises one, and the provider-wide evidence below counts 1
 * only for an answer that carries the endpoint's result. No response
 * carries a meter, so there is no consolidate.
 */
export default defineProvider({
    name: "realtyapi",
    meta: {
        displayName: "RealtyAPI",
        summary: "Live US home listings, home details, price history and " +
            "market trends from Zillow, Realtor.com and Redfin, one key.",
        description: "Real estate data read live from the listing sites " +
            "themselves: search homes for sale, for rent or recently sold " +
            "on Zillow, Realtor.com and Redfin by place or by a point and " +
            "radius, with each site's own filters (price, beds, baths, " +
            "home type, days on market, sold window); read one home's full " +
            "record by address or by the site's own id (price, Zestimate " +
            "and Redfin Estimate, facts and features, photos, price and " +
            "tax history, schools, the listing agent); a Zillow home's " +
            "price history; Zillow place and address suggestions; and " +
            "monthly housing market trends for a ZIP, city or county from " +
            "Redfin. One request credit per call that returns a result; a " +
            "miss is not billed. Results mirror what the site shows at " +
            "call time, so a field the site does not show is absent, " +
            "never estimated. Will not: return MLS feeds, off-market owner " +
            "or contact data, or homes outside the US (RealtyAPI's other " +
            "country sites are separate hosts not in this connector).",
        homepageUrl: "https://www.realtyapi.io",
        docsUrl: "https://www.realtyapi.io/docs/introduction",
        categories: ["real-estate"],
        /** Provider-wide caveats (concatenated before each endpoint's). */
        notes: [
            "Every completed lookup answers HTTP 200. A miss or a failed " +
            "read of the site carries a `message` starting with a code " +
            "such as `404:` or `500:` (Redfin detail and market answers: " +
            '`status: "error"`) and an empty result; it is not billed.',

            "Ids chain across endpoints of the SAME site only: a Zillow " +
            "zpid, a Realtor.com property_id, and a Redfin property_id " +
            "plus listing_id each come from that site's own search " +
            "results.",
        ],
    },
    auth: { inject: presets.auth.header("x-realtyapi-key") },
    // Detail reads fan out to several pages of the site (Redfin's runs to
    // 200 KB+), and Zillow/Redfin searches can take 20-30 s on a cold
    // region; 60 s bounds both with room.
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    output: {
        /** RealtyAPI's non-2xx bodies are `{error}` (key missing, invalid,
         *  or out of credits; unknown path) — read `error`, then
         *  `message`. Runs only on provider-error envelopes, after the
         *  engine forced zero usage; the raw body rides under `raw`. */
        fromError: ({ data, utils }) => {
            const error = utils.json.optionalGet(data.output, "$.error");
            const message = utils.json.optionalGet(data.output, "$.message");
            const text = [error, message].find((v) =>
                typeof v === "string" && v !== ""
            );
            return {
                message: typeof text === "string" ? text : "RealtyAPI error",
                raw: data.output,
            };
        },
    },
    usage: {
        /** THE credit system (design D26): RealtyAPI request credits — one
         *  pool, so id `default`. */
        credits: { default: { label: "RealtyAPI request credits" } },
        /** One credit per call that returned the endpoint's result; every
         *  endpoint inherits it. */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "calls with a result",
            description: "one call whose answer carried the endpoint's " +
                "result (a home, a non-empty result list, a price " +
                "history, suggestions, or market trends)",
            consumes: { credit: "default", amount: 1 },
        },
        /** The one-call promise: every endpoint is one request. */
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** 0|1 off the RAW 200 body, generic across the three sites. A
         *  coded failure (`message` starting `4xx`/`5xx`/`Error`, or a
         *  Redfin `status` of `error`/`4xx`) is 0 outright. Otherwise 1
         *  when the body carries the result its endpoint returns — each
         *  endpoint's answer has exactly one of these keys:
         *    - `searchResults` (every search), `priceHistory` (Zillow
         *      price history), `results` (Zillow suggestions), `sections`
         *      (Redfin market trends): a non-empty array;
         *    - `propertyDetails.zpid` (Zillow full record) or
         *      `PropertyZPID` (Zillow key facts): non-null — an unknown
         *      zpid answers `200: Success` with every field null;
         *    - `detail` (Realtor.com) or `details.aboveTheFold` (Redfin):
         *      a non-empty object — unknown Redfin ids answer
         *      `status: success` with an empty `aboveTheFold`. */
        evidence: ({ data }) => {
            const body = data.output;
            let hit = 0;
            if (
                typeof body === "object" && body !== null &&
                !Array.isArray(body)
            ) {
                const message = body.message;
                const status = body.status;
                const failed = (typeof message === "string" &&
                    /^\s*(?:[45]\d\d|error)\b/i.test(message)) ||
                    (typeof status === "string" &&
                        /^\s*(?:error|[45]\d\d)\s*$/i.test(status));
                if (!failed) {
                    for (
                        const key of [
                            "searchResults",
                            "priceHistory",
                            "results",
                            "sections",
                        ]
                    ) {
                        const value = body[key];
                        if (Array.isArray(value) && value.length > 0) hit = 1;
                    }
                    const zillow = body.propertyDetails;
                    if (
                        typeof zillow === "object" && zillow !== null &&
                        !Array.isArray(zillow) &&
                        zillow.zpid !== null && zillow.zpid !== undefined
                    ) hit = 1;
                    if (
                        body.PropertyZPID !== null &&
                        body.PropertyZPID !== undefined
                    ) hit = 1;
                    const detail = body.detail;
                    if (
                        typeof detail === "object" && detail !== null &&
                        !Array.isArray(detail) &&
                        Object.keys(detail).length > 0
                    ) hit = 1;
                    const details = body.details;
                    if (
                        typeof details === "object" && details !== null &&
                        !Array.isArray(details)
                    ) {
                        const fold = details.aboveTheFold;
                        if (
                            typeof fold === "object" && fold !== null &&
                            !Array.isArray(fold) &&
                            Object.keys(fold).length > 0
                        ) hit = 1;
                    }
                }
            }
            return { counts: { RESULT: hit } };
        },
    },
});
