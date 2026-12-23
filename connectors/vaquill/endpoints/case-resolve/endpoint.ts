import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `POST /us/cases/resolve`: reporter citations, or a whole document, to the
 * cases they name.
 *
 * The vendor charges 1 credit per DISTINCT citation, found or not (2 before
 * its 2026-12-17 price cut); a string that is not a citation is free. THE
 * CALLER PAYS PER DISTINCT CITATION THAT MATCHES A CASE, as the hosted
 * connector bills it: a citation that matches nothing is the broker's cost.
 * So the endpoint's own `consolidate` never adopts the vendor's claim, and
 * the count that settles is read off the answer, never worked out from the
 * receipt: Vaquill's `distinctCitations` (the citations it charged) less the
 * distinct `not_found` ones. A 0 receipt bills nothing.
 *
 * `includeStatus` is not offered: Vaquill answers it with 422 until its
 * citator is served.
 */
export default defineEndpoint({
    meta: {
        displayName: "Resolve Case Citations",
        summary: "Resolve US case citations, or every one in a document, to " +
            "the cases they name.",
        description: "Check the case citations in a brief or in model " +
            "output. Takes up to 100 reporter citations, or a document to " +
            "find them in. Each result has a status: resolved (with the " +
            "case), ambiguous (with candidates, none picked), not_found, or " +
            "unparsed (not a reporter citation); results from a document " +
            "also carry the position and the pinpoint page. not_found means " +
            "the case is not in this collection. It does not prove the " +
            "citation is fake. An ambiguous citation can list the same case " +
            "twice: compare the candidates.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/resolve-citations-to-cases",
        categories: ["legal-research"],
        notes: [
            "1 credit per distinct citation that matches one or more cases. " +
            "A citation that matches no case is free, and so is a string " +
            "that is not a citation.",
            "The hold for a text is the citations it seems to hold, read " +
            "by their shape (volume, reporter, page), at most 300.",
            "To read a resolved case's opinion, pass case.leadOpinionId " +
            "(when it is not null) to the opinion text endpoint; case is " +
            "null unless status is resolved. Statute and regulation " +
            "citations go to the statutes resolver.",
        ],
    },
    request: { method: "POST", path: "/us/cases/resolve" },
    // A long document resolves hundreds of citations in one call.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    input: { schema: { body: zInput } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "matched citations",
            description: "one per distinct citation that matches a case; a " +
                "citation that matches none is free",
        },
        /** Every distinct citation matches. For `citations`, the distinct
         *  entries. For `text`, the distinct shapes of a citation: a volume
         *  of up to four digits, a reporter (which may hold a short group in
         *  parentheses, 'U.S. (1 Cranch)'), and a page, read after runs of
         *  whitespace and dashes become one space. Only the volume is
         *  consumed, so every number gets its turn as one; '2d' and '4th'
         *  are part of a reporter. Measured against 348 citations Vaquill
         *  named, it missed none and ran 25% to 44% high; a citation it
         *  misses settles above the hold. Spacing, dots and case do not
         *  tell two citations apart. `Set` is not a whitelisted
         *  closed-term global, so each distinct count is an indexOf
         *  filter. */
        estimate: ({ data }) => {
            const body = data.input.body;
            if ("text" in body) {
                const keys = Array.from(
                    body.text.slice(0, 200_000)
                        .replace(/_(?=\d)|(?<=\d)_/g, " ")
                        .replace(/[\s\p{Pd}]+/gu, " ")
                        .matchAll(
                            /\b\d{1,4}(?!(?:st|nd|rd|d|th)\b)(?= ?([a-z](?:[a-z0-9.'’&¶ ]|\([a-z0-9.' ]{1,20}\)){0,30}?[ .¶]\d[\d,]*[a-ce-z]?\b))/gi,
                        ),
                    (shape) =>
                        (shape[0] + shape[1]).replace(/[\s.]+/g, "")
                            .toLowerCase(),
                );
                const shapes = keys.filter((key, at) =>
                    keys.indexOf(key) === at
                ).length;
                return {
                    counts: { RESULT: Math.min(300, Math.max(1, shapes)) },
                };
            }
            const cites = body.citations;
            return {
                counts: {
                    RESULT: cites.filter((cite, at) =>
                        cites.indexOf(cite) === at
                    ).length,
                },
            };
        },
        /** Distinct citations that matched a case: `distinctCitations` less
         *  the distinct `not_found` rows, 0 when Vaquill charged nothing. A
         *  row of a `text` call names its citation; a row of a `citations`
         *  call only has the `index` of the entry it answers. */
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const charged = utils.json.optionalGet(
                data.output,
                "$.distinctCitations",
            );
            const found = utils.json.optionalGet(data.output, "$.results");
            if (
                typeof receipt !== "number" || receipt <= 0 ||
                typeof charged !== "number" || !Array.isArray(found)
            ) {
                return { counts: { RESULT: 0 } };
            }
            const body = data.input.body;
            const sent: unknown[] = "citations" in body ? body.citations : [];
            const missed: string[] = [];
            for (const row of found) {
                if (
                    row === null || typeof row !== "object" ||
                    Array.isArray(row) || row.status !== "not_found"
                ) continue;
                const cite = typeof row.citation === "string"
                    ? row.citation
                    : sent[Number(row.index)];
                const key = typeof cite === "string"
                    ? cite.replace(/[\s.]+/g, "").toLowerCase()
                    : "#" + String(row.index);
                if (missed.indexOf(key) === -1) missed.push(key);
            }
            return {
                counts: {
                    RESULT: Math.max(0, Math.floor(charged) - missed.length),
                },
            };
        },
        /** The provider-wide receipt strip, without the claim: the
         *  vendor's charge covers every distinct citation, and the caller
         *  pays only for the ones that matched. The claim stays empty, so
         *  the derived fold settles; the difference is the broker's cost. */
        consolidate: ({ data, utils }) => ({
            credits: {},
            output: utils.json.pluck(data.output, "$.creditsConsumed").rest,
        }),
    },
});
