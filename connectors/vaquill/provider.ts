import { defineProvider, presets } from "@shared/core";

/**
 * Vaquill: US primary law as an API.
 *
 * Every endpoint is a synchronous call against
 * `https://api.vaquill.ai/api/v1/...` with a `vq_key_` bearer token, so the
 * whole connector is the exa shape (sync POST + body) with the akta shape
 * (sync GET + queryParams) alongside it. Nothing here needs a lifecycle.
 *
 * VAQUILL'S CHARGE IS THE BILL (as the hosted connector bills it): every
 * endpoint but the two citation resolvers settles on the vendor's own
 * `creditsConsumed` through the provider-level `consolidate` below, empty
 * answers included. An empty search or list page that Vaquill charges is
 * charged. What Vaquill refunds reports 0, a 0 claims nothing, and the
 * derived fold settles instead. Every endpoint's evidence reads the same
 * receipt and counts nothing unless it is above 0, so a refund, or a
 * response with no receipt at all, bills nothing (zero units bill $0, as
 * the hosted connector settles). Behind that gate each evidence still
 * counts 0 in the cases Vaquill refunds (an empty count or browse level, a
 * section nothing cites, a filtered statute search that matches nothing, an
 * opinion with no text, and the rest), so the fold agrees with a charged
 * receipt. The two resolvers bill only the citations that match (their
 * own `consolidate`): a citation that matches nothing is Vaquill's charge
 * and the broker's cost.
 *
 * RATE CARD: the pinned `consumes.amount`s across this connector are the
 * published per-endpoint credit prices from
 * https://api.vaquill.ai/api/v1/api-credits/pricing, read 2026-12-22 (after
 * Vaquill's 2026-12-17 price cut). That endpoint is the machine-readable
 * card and is free and unauthenticated, so a repricing is checkable without
 * a key.
 *
 * ONE pool, and the vendor reports its own draw on every response, so the
 * provider owns both halves of the settle: `credits` declares the pool,
 * `consolidate` lifts `creditsConsumed` out of the payload as the claim.
 */
export default defineProvider({
    name: "vaquill",
    meta: {
        displayName: "Vaquill",
        summary: "US statutes, regulations, court rules and case law.",
        description: "US primary law and case law for agents: search and " +
            "retrieve the United States Code, the Code of Federal " +
            "Regulations, statutory codes and administrative regulations " +
            "for all 50 states, DC and five territories, constitutions, " +
            "court rules, the Federal Register, executive orders, and " +
            "agency guidance, plus the opinions of US federal and state " +
            "courts with their judges, dockets and oral arguments. Resolve " +
            "a statute or case citation, or every case citation in a " +
            "brief, to the record it names; read a section as it stood on " +
            "a past date; and see which cases cite a case and how they " +
            "treated it.",
        homepageUrl: "https://www.vaquill.ai",
        docsUrl: "https://www.vaquill.ai/docs/api-guide/quickstart",
        categories: ["legal-research"],
        notes: [
            "United States law only.",
            "Every response reports its own charge on `creditsConsumed`, " +
            "and that figure settles the bill, empty answers included. " +
            "Read it rather than multiplying a list price.",
            "What Vaquill refunds is free: an unmatched cross-state " +
            "comparison, an empty count or browse level, a section nothing " +
            "cites, a chapter that defines nothing, a filtered statute search " +
            "that matches nothing, an opinion with no text. The two citation " +
            "resolvers bill only the citations that match.",
            "Section identifiers (`actId`) are stable and hierarchical, so " +
            "a hit from search feeds straight into every section endpoint " +
            "with no second lookup.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.vaquill.ai/api/v1" },
    /** Retrieval runs a hybrid dense + sparse search and a cross-encoder
     *  rerank, so a cold search is seconds rather than milliseconds. The
     *  four calls that can outrun this (search, sections, the case
     *  resolver, the opinion batch) raise it to 90 s on their own. */
    timeouts: { requestMs: 60_000, runMs: 60_000 },
    usage: {
        /** THE credit system (design D26): Vaquill meters in its own
         *  credits, one pool, published at $0.01 each. The $/credit
         *  conversion stays the broker card's job. */
        credits: { default: { label: "Vaquill credits" } },
        /** The vendor's OWN claim (design D27). Every billable response
         *  carries a top-level `creditsConsumed`; the coverage matrix, whose
         *  body is a `{ data, meta }` envelope, carries it on `meta`. Pluck
         *  both carriers out, claim the one present, and leave the rest of
         *  the envelope alone.
         *
         *  The entry is OMITTED when the field is absent, never `?? 0`, so
         *  an unmetered response falls back to the derived fold, which
         *  counts nothing without a receipt above 0. A present 0 is a real
         *  answer here and prunes to an empty claim: it is what the free
         *  endpoints report, and what a refunded miss reports. */
        consolidate: ({ data, utils }) => {
            const top = utils.json.pluck(data.output, "$.creditsConsumed");
            const meta = utils.json.pluck(top.rest, "$.meta.creditsConsumed");
            const value = typeof top.value === "number"
                ? top.value
                : meta.value;
            return {
                credits: {
                    ...(typeof value === "number" ? { default: value } : {}),
                },
                output: meta.rest,
            };
        },
    },
});
