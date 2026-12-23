import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zStatuteSectionsBody } from "./schema/inputs.ts";

/**
 * `POST /us/statutes/sections`: metadata for up to 50 sections in one call.
 *
 * Billed PER SECTION RETURNED at the single-section rate (1 credit), not per
 * id asked for: an id that resolves to nothing lands in `notFound` and is
 * not charged, and duplicates are collapsed (live 2026-09-17: one good id
 * sent twice plus one unknown id billed the one section).
 *
 * `includeBody` adds 1 credit per returned section that carries text, so a
 * section with its text costs what the body endpoint does (live 2026-12-22:
 * one id with its body reported 2). An id written as a citation adds the
 * 1-credit lookup on its own line, refunded when the citation does not
 * resolve (`ACT_ID_SHAPE` in ../../schema/common.ts; the hooks repeat it).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Sections in Bulk",
        summary: "Get citation, hierarchy, status, and source links for up " +
            "to 50 law sections in one call.",
        description: "Batch form of the single-section lookup: enrich a " +
            "whole page of search results in one round trip instead of one " +
            "call per actId. Returns sections (full records in the order " +
            "the ids were supplied: citation, hierarchy breadcrumb, " +
            "actStatus, goodLawStatus, amendment history, " +
            "cross-references, official source links), count, notFound, " +
            "and notFoundDetail, which says whether a missed id was " +
            "hand-assembled and suggests the real ids. Supports inline full " +
            "text per section. Suited for hydrating search hits, " +
            "refreshing a saved citation list, and bulk status checks.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/get-metadata-for-many-statute-sections",
        categories: ["legal-research"],
        notes: [
            "1 credit per section returned; duplicate ids and ids that " +
            "match nothing are free. With includeBody: true, each returned " +
            "section that carries full text adds 1 credit.",
            "Each citation passed instead of an actId adds 1 credit.",
        ],
    },
    request: { method: "POST", path: "/us/statutes/sections" },
    // Up to 50 inline bodies in one call, like a search page.
    timeouts: { requestMs: 90_000, runMs: 90_000 },
    input: {
        schema: {
            body: zStatuteSectionsBody.extend({
                includeBody: zStatuteSectionsBody.shape.includeBody.unwrap()
                    .default(false),
            }),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                section: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "section metadata",
                    description: "one per section actually returned",
                },
                body: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "inline full text",
                    description:
                        "one per returned section that carries full text " +
                        "under includeBody",
                },
                lookup: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "citation lookup",
                    description: "one per distinct id written as a " +
                        "citation; refunded when it does not resolve",
                },
            },
        },
        /** The request list is all a pre-run promise can read, so the
         *  estimate assumes every id resolves. A batch with misses settles
         *  BELOW this, never above. */
        estimate: ({ data }) => {
            // DISTINCT ids: the vendor collapses duplicates before pricing,
            // so three copies of one actId bill once (verified live).
            // `Set` is not a whitelisted closed-term global.
            const ids = data.input.body.actIds;
            const distinct = ids.filter((id, at) => ids.indexOf(id) === at);
            const cited = distinct.filter((id) =>
                !/^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/.test(id)
            ).length;
            return {
                counts: {
                    section: distinct.length,
                    ...(data.input.body.includeBody
                        ? { body: distinct.length }
                        : {}),
                    ...(cited > 0 ? { lookup: cited } : {}),
                },
            };
        },
        /** Count what came back. `notFound` ids are not charged, and a row
         *  whose text could not be resolved carries `body: null` and is not
         *  charged for the body line. A citation is counted only when it is
         *  not listed in `notFound`, which echoes the ids as sent. */
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const found = utils.json.optionalGet(data.output, "$.sections");
            const rows = Array.isArray(found) ? found : [];
            const bodies = rows.filter((row) =>
                row !== null && typeof row === "object" &&
                !Array.isArray(row) && typeof row.body === "string" &&
                row.body.length > 0
            ).length;
            const missed = utils.json.optionalGet(data.output, "$.notFound");
            const misses = Array.isArray(missed) ? missed : [];
            const ids = data.input.body.actIds;
            const cited = ids.filter((id, at) =>
                ids.indexOf(id) === at && misses.indexOf(id) === -1 &&
                !/^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/.test(id)
            ).length;
            return {
                counts: {
                    section: paid ? rows.length : 0,
                    ...(paid && bodies > 0 ? { body: bodies } : {}),
                    ...(paid && cited > 0 ? { lookup: cited } : {}),
                },
            };
        },
    },
});
