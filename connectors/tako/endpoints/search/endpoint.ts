import { defineEndpoint, type Json, Unit, UsageModelKind } from "@shared/core";
import {
    DATA_SOURCE_DESCRIPTION,
    SOURCES_DESCRIPTION,
    WEB_SOURCE_DESCRIPTION,
    zDataSourceSettings,
    zSearchBody,
    zSources,
    zWebSourceSettings,
} from "./schema/inputs.ts";

/** `count` keeps the mirror's optional field, with no default: Tako's own
 *  default for a missing count follows `flat_results.max_results`, and a
 *  sent count always stands (owner decision 2026-12-30, from the review of
 *  PR #255). `max_rows` 20 is always sent: without it Tako inlines up to
 *  the account's inline row cap, which is not measured, so the hold could
 *  only take the worst case (owner decision 2026-12-30). */
const zDataSourceBinding = zDataSourceSettings.omit({ variable_cost: true })
    .extend({
        include_contents: zDataSourceSettings.shape.include_contents.unwrap()
            .default(false),
        max_rows: zDataSourceSettings.shape.max_rows.unwrap().default(20)
            .describe(
                "Maximum rows to inline per card when include_contents is " +
                    "true (default 20). A card returns at most this many " +
                    "rows, and every row returned is billed. A people or " +
                    "company list shows its top matches: a max_rows past " +
                    "them, the default 20 included, inlines up to that many " +
                    "rows of the list's export instead, billed at the " +
                    "list's row rate. The cards of one response share a " +
                    "budget of 2,000 billable rows, spent in card order: " +
                    "once it is spent, a later card returns a short " +
                    "preview, billed too, or no rows, with content.truncated " +
                    "true. Three cards asked for 1,000 rows each returned " +
                    "1,000, 1,000 and 20 rows. Export a card's webpage_url " +
                    "for the rest of its rows.",
            ),
        max_variable_cost_usd: zDataSourceSettings.shape.max_variable_cost_usd
            .unwrap().default(0.25).describe(
                "Cap on Tako's per-unit data fee for this search, in USD " +
                    "(default 0.25, also when null: omitting it never lifts " +
                    "the cap): website traffic and SEO cards add a fee per " +
                    "unit of data. A card whose fee does not fit comes " +
                    "back as a placeholder (placeholder.reason 'over_cap'); " +
                    "export its webpage_url to get the data. The hold is the " +
                    "base price plus this cap, plus the worst case of the " +
                    "inlined cards and rows when include_contents is true, " +
                    "so with inlined rows a cap of 0 still holds more than " +
                    "the base price. You pay what Tako charges: the base " +
                    "price, the fee of the cards served and the inlined " +
                    "cards and rows.",
            ),
    });

const zWebSourceBinding = zWebSourceSettings.extend({
    highlights: zWebSourceSettings.shape.highlights.unwrap().default(true),
});

export default defineEndpoint({
    meta: {
        displayName: "Search",
        summary: "Search licensed data charts and the web in one call; get " +
            "cited cards and pages.",
        description: "Answers a natural-language question with data cards " +
            "from a knowledge graph of licensed, structured sources and with " +
            "live web results. Returns cards (title, description, chart " +
            "image, embed and webpage URLs, sources, methodologies, data " +
            "freshness, relevance, export price and graph node ids) and web " +
            "results (title, URL, snippet or highlights, publish date). " +
            "Supports fast, instant and deep effort, data-only or web-only " +
            "searches, inlined card rows as CSV or JSON, pinned graph nodes, " +
            "domain and date filters, news category, location and locale, " +
            "one flat result list, and follow-up suggestions. Suited for " +
            "stock prices and company fundamentals, economic indicators, " +
            "website traffic and SEO, sports, weather, prediction markets " +
            "and demographics. Phrase the query the way a person would ask " +
            "it, such as 'Nvidia revenue by segment' or 'unemployment rate " +
            "in Texas'. To get a card's rows or a web result's full text, " +
            "pass the card's webpage_url or the web result's url to " +
            "tako#v1/contents.",
        docsUrl:
            "https://docs.tako.com/documentation/integrating-tako/search/overview",
        categories: ["web-search", "macro", "equities"],
        notes: [
            "Tako charges $0.007 a search, or $0.012 at effort 'deep', also " +
            "when nothing is found.",
            "Rows inlined with sources.data.include_contents add $0.001 per " +
            "card plus the card's row rate: from $0.01 per 1,000 rows, $1.50 " +
            "per 1,000 for people and company lists.",
            "Website traffic and SEO cards add a per-unit charge, which " +
            "sources.data.max_variable_cost_usd caps.",
            "The metered line is in credits of $0.00001, so it bills exactly " +
            "what Tako charges above the base price.",
            "With the defaults a search holds $0.257 ($0.262 at 'deep'): the " +
            "base price plus the $0.25 default cap. If you need no traffic " +
            "or SEO cards, send sources.data.max_variable_cost_usd 0 with " +
            "sources.web {} to hold only the base price.",
            "With sources.data.include_contents the hold adds $0.001 per " +
            "card and $1.60 per 1,000 rows, the most Tako bills for a row, " +
            "for up to 4 cards (8 at 'deep') and at most 2,000 rows plus 20 " +
            "per card. Most cards bill far less.",
            "Sending sources without a data key searches only the web, and " +
            "without a web key searches only data.",
            "sources.data.strict true needs a non-empty sources.data.node_ids; " +
            "Tako answers 400 otherwise, unbilled.",
            "Do not send output_settings.flat_results.snippet_max_chars " +
            "together with sources.web.snippet_max_chars: Tako answers 400, " +
            "unbilled.",
            "Cite each card's sources when you show its data: Tako's terms " +
            "require the attribution.",
            "A card without a content field cannot be exported: the export " +
            "answers 403.",
            "Where a field accepts null, null reads as omitted: its default, " +
            "if any, applies.",
        ],
    },
    request: { method: "POST", path: "/v3/search" },
    input: {
        schema: {
            body: zSearchBody.omit({ variable_cost: true, zdr: true }).extend({
                effort: zSearchBody.shape.effort.unwrap().default("fast"),
                // `minProperties` rides `.meta()` (heygen decision), so an
                // empty object, which Tako answers 400, never reaches it.
                sources: zSources.extend({
                    data: zDataSourceBinding.describe(DATA_SOURCE_DESCRIPTION)
                        .optional(),
                    web: zWebSourceBinding.describe(WEB_SOURCE_DESCRIPTION)
                        .optional(),
                }).meta({ description: SOURCES_DESCRIPTION, minProperties: 1 })
                    .prefault({ data: {}, web: {} }),
            }),
        },
        /** Null reads as absent where Tako's OpenAPI types a field
         *  nullable (the schema takes null nowhere else): a null
         *  `sources.data` max_rows or max_variable_cost_usd sends the
         *  binding default above, as the estimate reads it, and any other
         *  null field, `count` included, is not sent. */
        toRequest: ({ data, utils }) => {
            const body = data.input.body ?? {};
            const source = utils.json.optionalGet(body, "$.sources.data");
            const filled = source === undefined ? body : utils.json.merge(
                body,
                {
                    sources: {
                        data: {
                            max_rows:
                                utils.json.optionalGet(source, "$.max_rows") ??
                                    20,
                            max_variable_cost_usd: utils.json.optionalGet(
                                source,
                                "$.max_variable_cost_usd",
                            ) ?? 0.25,
                        },
                    },
                },
            );
            const dropNull = (value: Json): Json =>
                value !== null && typeof value === "object" &&
                    !Array.isArray(value)
                    ? Object.fromEntries(
                        Object.entries(value)
                            .filter(([, field]) => field !== null)
                            .map(([key, field]) => [key, dropNull(field)]),
                    )
                    : value;
            return { ...data.input, body: dropNull(filled) };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.007 },
                    label: "base price",
                    description: "one search Tako charged for; a $0 " +
                        "receipt is free",
                },
                deep: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.005 },
                    label: "deep effort",
                    description: "the $0.005 Tako adds at effort 'deep'",
                },
                metered: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    consumes: { credit: "default", amount: 0.00001 },
                    label: "usage above base price, $0.00001 units",
                    description: "inlined card data and per-unit data " +
                        "such as website traffic",
                },
            },
        },
        /** Hold: the base price, the deep line, and every credit above the
         *  base the request allows: the per-unit cap, plus, with inlined
         *  rows, $0.001 a card and $1.60 per 1,000 rows (the sum of every
         *  paid feed's row rate, as Tako stated it; the dearest recorded
         *  row was $1.50). Tako returns at most 4 cards at fast and instant
         *  and 8 at deep, whatever `count` says; without a `count` the hold
         *  takes that cap, since Tako may size the search by
         *  `flat_results.max_results` instead.
         *  Rows per response: Tako's docs disagree. The OpenAPI
         *  (`ContentItem.truncated`) says the cards "share a
         *  2,000-billable-row budget and a 20,000-row budget"; the pricing
         *  page says "All cards share a budget of 20,000 inline rows". The
         *  hold follows the 2,000 billable rows of
         *  `fixtures/recorded-search-inline-rows.json` (2026-12-14). The
         *  budget is spent in card order, and a card past it still returns
         *  a short preview, billed too: three cards asked for 1,000 rows
         *  each returned 1,000, 1,000 and 20, and all 2,020 were billed. So
         *  the hold allows the budget plus a 20-row preview per card, and
         *  never more than cards × max_rows. The recording has
         *  $0.01-per-1,000 cards: that people and company list cards stop
         *  at 2,000 too is inferred, not recorded. Change these numbers
         *  when Tako's pricing page names a dearer feed or another row
         *  budget.
         *  A null max_rows or max_variable_cost_usd reads as its default,
         *  as `toRequest` sends it, and a null count as no count. The cap
         *  is read at 6 decimals so 0.07 is 7,000 credits, not 7,001. */
        estimate: ({ data }) => {
            const model = data.usage.model;
            if (model.kind !== "COMPOSITE") return { counts: {} };
            const metered = model.components.metered;
            if (metered?.kind !== "PER_UNIT") return { counts: {} };
            const unit = metered.consumes.amount;
            const body = data.input.body;
            const deep = body.effort === "deep";
            const source = body.sources.data;
            let above = 0;
            if (source !== undefined) {
                const cap = source.max_variable_cost_usd ?? 0.25;
                above += Math.ceil(Number((cap / unit).toFixed(6)));
                if (source.include_contents) {
                    const most = deep ? 8 : 4;
                    const cards = Math.min(source.count ?? most, most);
                    const rows = Math.min(
                        cards * (source.max_rows ?? 20),
                        2_000 + 20 * cards,
                    );
                    above += cards * Math.round(0.001 / unit) +
                        rows * Math.round(0.0016 / unit);
                }
            }
            return {
                counts: {
                    call: 1,
                    ...(deep ? { deep: 1 } : {}),
                    ...(above > 0 ? { metered: above } : {}),
                },
            };
        },
        /** What the answer cost, in credits: the receipt, or without one the
         *  base price plus the `cost` of each card delivered inline or as a
         *  link (in `cards`, or flat `results` of type `data`). A `quote`
         *  carries a price, not a charge, and a web result's `cost` is the
         *  price of a later export even when its text is inlined. An answer
         *  with neither a receipt nor a result list is not a search that
         *  found nothing: $0. A $0 charge counts nothing; otherwise `call`,
         *  `deep` at effort deep, and `metered` for the rest above the base. */
        evidence: ({ data, utils }) => {
            const model = data.usage.model;
            if (model.kind !== "COMPOSITE") return { counts: {} };
            const { call, deep, metered } = model.components;
            if (
                call?.kind !== "PER_UNIT" || deep?.kind !== "PER_UNIT" ||
                metered?.kind !== "PER_UNIT"
            ) return { counts: {} };
            const unit = metered.consumes.amount;
            const isDeep = data.input.body.effort === "deep";
            const base = Math.round(call.consumes.amount / unit) +
                (isDeep ? Math.round(deep.consumes.amount / unit) : 0);
            const out = data.output;
            const total = utils.json.optionalGet(out, "$.usage.total_cost_usd");
            let credits = 0;
            if (typeof total === "number" && total >= 0) {
                credits = Math.round(total / unit);
            } else {
                const listed = utils.json.optionalGet(out, "$.cards");
                const results = utils.json.optionalGet(out, "$.results");
                const lists = [
                    listed,
                    utils.json.optionalGet(out, "$.web_results"),
                    results,
                ];
                if (!lists.some(Array.isArray)) return { counts: {} };
                const cards = [
                    ...(Array.isArray(listed) ? listed : []),
                    ...(Array.isArray(results)
                        ? results.filter((result) =>
                            utils.json.optionalGet(result, "$.type") === "data"
                        )
                        : []),
                ];
                credits = base;
                for (const card of cards) {
                    const delivery = utils.json.optionalGet(
                        card,
                        "$.content.delivery",
                    );
                    const cost = utils.json.optionalGet(card, "$.content.cost");
                    if (
                        (delivery === "inline" || delivery === "url") &&
                        typeof cost === "number" && cost > 0
                    ) {
                        credits += Math.round(cost / unit);
                    }
                }
            }
            if (credits === 0) return { counts: {} };
            const above = Math.max(0, credits - base);
            return {
                counts: {
                    call: 1,
                    ...(isDeep ? { deep: 1 } : {}),
                    ...(above > 0 ? { metered: above } : {}),
                },
            };
        },
    },
});
