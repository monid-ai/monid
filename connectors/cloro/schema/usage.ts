import type { UsageConsolidateFn, UsageEvidenceFn } from "@shared/core";

/**
 * AN EMPTY ANSWER IS FREE TO THE CALLER. cloro charges every 200, also one
 * that holds nothing. Each endpoint therefore meters its base line as 1 or
 * 0, and its own `consolidate` claims the receipt only when the answer
 * holds something: an empty claim falls back to the derived fold, and the
 * evidence of an empty answer counts no line at all, add-ons included.
 *
 * The two fns of an endpoint must apply the same test. A closed-term fn
 * cannot call a helper, so the test is written out in each; the case tables
 * in provider.test.ts run against both. The fns that several endpoints use
 * are here, and the compiler interns each one once.
 */

/**
 * The answer engines. cloro's own test for a refusal or a canned message is
 * no sources and fewer than 160 characters
 * (https://cloro.com/docs/guides/error-handling, "Empty responses from AI
 * providers"). Two kinds of short answer did return something and are
 * billed: one with any card, and a text the engine searched pages for.
 *
 * The base line is `call` on a COMPOSITE. A model with one line is a
 * PER_UNIT leaf (AI Mode), and its counts key is the unit.
 */
export const assistantEvidence = (
    { data, utils }: Parameters<UsageEvidenceFn>[0],
): { counts: Record<string, number> } => {
    const has = (block: string) => {
        const items = utils.json.optionalGet(data.output, "$.result." + block);
        return Array.isArray(items) && items.length > 0;
    };
    const raw = utils.json.optionalGet(data.output, "$.result.text");
    const text = typeof raw === "string" ? raw : "";
    const answered = text.length >= 160 || has("sources") ||
        has("shoppingCards") || has("inlineProducts") || has("images") ||
        has("videos") || has("map") || has("places") || has("ads") ||
        // AI Mode nests the list: `ads: { title, ads: [...] }`
        has("ads.ads") ||
        (text.trim() !== "" && has("searchedPages"));
    const model = data.usage.model;
    const base = model.kind === "PER_UNIT" ? model.unit : "call";
    const state = utils.json.optionalGet(data.input.body ?? null, "$.state");
    return {
        counts: {
            [base]: answered ? 1 : 0,
            ...(answered && state !== undefined ? { state_targeting: 1 } : {}),
        },
    };
};

/** The receipt, claimed only for an answer that `assistantEvidence` counts. */
export const assistantConsolidate = (
    { data, utils }: Parameters<UsageConsolidateFn>[0],
) => {
    const has = (block: string) => {
        const items = utils.json.optionalGet(data.output, "$.result." + block);
        return Array.isArray(items) && items.length > 0;
    };
    const raw = utils.json.optionalGet(data.output, "$.result.text");
    const text = typeof raw === "string" ? raw : "";
    const answered = text.length >= 160 || has("sources") ||
        has("shoppingCards") || has("inlineProducts") || has("images") ||
        has("videos") || has("map") || has("places") || has("ads") ||
        has("ads.ads") ||
        (text.trim() !== "" && has("searchedPages"));
    const creditsCharged = utils.json.optionalGet(
        data.lifecycle?.state ?? null,
        "$.data.creditsCharged",
    );
    return {
        credits: {
            ...(answered && typeof creditsCharged === "number"
                ? { default: creditsCharged }
                : {}),
        },
    };
};

/**
 * A search results page, claimed only when a block on it holds something.
 * The list names the blocks that do NOT count (suggestions, the result
 * counter, the page's own HTML links), so a block cloro adds later counts
 * without a change here. `localResultsMoreLink` is a plain string and never
 * counts.
 */
export const resultsPageConsolidate = (
    { data, utils }: Parameters<UsageConsolidateFn>[0],
) => {
    const result = utils.json.optionalGet(data.output, "$.result");
    const notResults = ["relatedSearches", "searchInformation", "html"];
    const found = Object.entries(result ?? {}).some(([block, value]) =>
        !notResults.includes(block) && value !== null &&
        typeof value === "object" && Object.keys(value).length > 0
    );
    const creditsCharged = utils.json.optionalGet(
        data.lifecycle?.state ?? null,
        "$.data.creditsCharged",
    );
    return {
        credits: {
            ...(found && typeof creditsCharged === "number"
                ? { default: creditsCharged }
                : {}),
        },
    };
};
