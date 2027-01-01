import { defineEndpoint, type Json, Unit, UsageModelKind } from "@shared/core";
import { zContentsBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Download Content",
        summary: "Fetch a data card's rows as CSV or JSON, or a web page's " +
            "text, up to a cost cap.",
        description: "Exports the content behind a search result: a data " +
            "card's rows from its webpage_url, or the extracted text of any " +
            "web page. Returns the rows inline as CSV, JSON records, a " +
            "compact typed dataset or card-specific JSON, or a short-lived " +
            "download link, with total and matching row counts, truncation, " +
            "column manifest, export price, premium record counts and the " +
            "cost of the export. Supports row limits and offsets for slices " +
            "of a list, premium contact and company fields, page text caps, " +
            "query-matched page passages and a free price quote. Suited for " +
            "loading full time series, people and company lists with " +
            "contacts, and reading cited pages in full. Find data cards and " +
            "pages to fetch with tako#v3/search, which returns each card's " +
            "webpage_url and export price.",
        docsUrl:
            "https://docs.tako.com/documentation/integrating-tako/contents/overview",
        categories: ["web-extraction"],
        notes: [
            "Tako charges $0.001 plus the card's row rate: from $0.01 per " +
            "1,000 rows, $1.50 per 1,000 for people and company lists. " +
            "premium adds $45 per 1,000 people or $22.50 per 1,000 companies " +
            "revealed. A web page is $0.001.",
            "max_cost_usd is required; the hold is max_cost_usd, at least " +
            "the $0.001 base. Tako prices the call before it reads any data " +
            "and answers 422 with error_type " +
            "COST_CAP_EXCEEDED and the price in quoted_cost_usd, unbilled, " +
            "when the price is above the cap.",
            "quote_only holds nothing and is free.",
            "The metered line is in credits of $0.00001, so it bills exactly " +
            "what Tako charges above the $0.001 base.",
            "A card that came back from a search without a content field " +
            "cannot be exported: Tako answers 403.",
            "Without max_rows, 'url' mode exports the whole card, up to " +
            "100,000 rows, and bills every row.",
            "offset does not work on a card with a date column, a sports " +
            "card or content_format 'card_json': Tako answers 422 to any " +
            "offset above 0.",
            "highlights works only on web pages: Tako rejects it on a card URL.",
            "premium does not work with content_format 'card_json': Tako " +
            "answers 400, unbilled.",
            "Where a field accepts null, null reads as omitted: its default, " +
            "if any, applies.",
        ],
    },
    request: { method: "POST", path: "/v1/contents" },
    input: {
        schema: {
            body: zContentsBody.omit({ zdr: true }).required({
                max_cost_usd: true,
            }).extend({
                mode: zContentsBody.shape.mode.unwrap().default("inline")
                    .describe(
                        "Delivery mode. 'inline' (default) returns the " +
                            "content in the response: card data up to 2,000 " +
                            "rows unless max_rows asks for more. 'url' " +
                            "returns a download link that expires 5 minutes " +
                            "after the call; fetching again after that " +
                            "bills again.",
                    ),
            }),
        },
        /** Null reads as absent where Tako's OpenAPI types a field
         *  nullable (max_rows, highlights, highlights.query; the schema
         *  takes null nowhere else): the field is not sent. */
        toRequest: ({ data }) => {
            const dropNull = (value: Json): Json =>
                value !== null && typeof value === "object" &&
                    !Array.isArray(value)
                    ? Object.fromEntries(
                        Object.entries(value)
                            .filter(([, field]) => field !== null)
                            .map(([key, field]) => [key, dropNull(field)]),
                    )
                    : value;
            return { ...data.input, body: dropNull(data.input.body ?? {}) };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 0.001 },
                    label: "base price",
                    description: "one card export or one web page Tako " +
                        "charged for; a $0 receipt is free",
                },
                metered: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    consumes: { credit: "default", amount: 0.00001 },
                    label: "usage above base price, $0.00001 units",
                    description: "card rows, premium records, and per-unit " +
                        "data such as website traffic",
                },
            },
        },
        /** Hold: `max_cost_usd`, at least the base price; Tako refuses a
         *  call priced above it, unbilled
         *  (`fixtures/recorded-cost-cap-exceeded.json`). Nothing for
         *  `quote_only`, which Tako never bills
         *  (`fixtures/recorded-contents-quote.json`). The cap is read at 6
         *  decimals so 0.07 is 7,000 credits, not 7,001. */
        estimate: ({ data }) => {
            const model = data.usage.model;
            if (model.kind !== "COMPOSITE") return { counts: {} };
            const call = model.components.call;
            const metered = model.components.metered;
            if (call?.kind !== "PER_UNIT" || metered?.kind !== "PER_UNIT") {
                return { counts: {} };
            }
            const body = data.input.body;
            if (body.quote_only === true) return { counts: {} };
            const unit = metered.consumes.amount;
            const above = Math.max(
                0,
                Math.ceil(Number((body.max_cost_usd / unit).toFixed(6))) -
                    Math.round(call.consumes.amount / unit),
            );
            return {
                counts: { call: 1, ...(above > 0 ? { metered: above } : {}) },
            };
        },
        /** What the answer cost, in credits: the receipt, or without one the
         *  `cost` of each item delivered inline or as a link (a `quote` item
         *  carries a price, not a charge). An answer with neither a receipt
         *  nor a `contents` list is $0. A $0 charge counts nothing; otherwise
         *  `call` and `metered` for the rest above the base. */
        evidence: ({ data, utils }) => {
            const model = data.usage.model;
            if (model.kind !== "COMPOSITE") return { counts: {} };
            const call = model.components.call;
            const metered = model.components.metered;
            if (call?.kind !== "PER_UNIT" || metered?.kind !== "PER_UNIT") {
                return { counts: {} };
            }
            const unit = metered.consumes.amount;
            const total = utils.json.optionalGet(
                data.output,
                "$.usage.total_cost_usd",
            );
            let credits = 0;
            if (typeof total === "number" && total >= 0) {
                credits = Math.round(total / unit);
            } else {
                const contents = utils.json.optionalGet(
                    data.output,
                    "$.contents",
                );
                if (!Array.isArray(contents)) return { counts: {} };
                for (const item of contents) {
                    const delivery = utils.json.optionalGet(
                        item,
                        "$.delivery",
                    );
                    const cost = utils.json.optionalGet(item, "$.cost");
                    if (
                        (delivery === "inline" || delivery === "url") &&
                        typeof cost === "number" && cost > 0
                    ) {
                        credits += Math.round(cost / unit);
                    }
                }
            }
            if (credits === 0) return { counts: {} };
            const above = Math.max(
                0,
                credits - Math.round(call.consumes.amount / unit),
            );
            return {
                counts: { call: 1, ...(above > 0 ? { metered: above } : {}) },
            };
        },
    },
});
