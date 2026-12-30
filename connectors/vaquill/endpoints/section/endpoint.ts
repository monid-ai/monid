import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zActIdPathParams } from "../../schema/common.ts";

/**
 * `GET /us/statutes/section/{act_id}`: one section's metadata.
 *
 * 1 credit, or 2 in all with `include=body` (live 2026-12-22); a 404
 * is not charged. A citation in place of the actId adds the 1-credit lookup
 * on its own line (`ACT_ID_SHAPE` in ../../schema/common.ts).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get Section Metadata",
        summary: "Get one law section's citation, hierarchy, status, and " +
            "official source links by actId.",
        description: "Look up a single section of US law by its actId. " +
            "Returns the full and short citation, title, hierarchy " +
            "breadcrumb, corpusType, jurisdiction, actStatus and " +
            "goodLawStatus, amendment years and history, effective and " +
            "enactment dates, USC and CFR cross-references, statutory " +
            "authority and implementing regulations, related Federal " +
            "Register documents, and links to every published format " +
            "(HTML, PDF, XML, plain text, DOCX). Suited for citing a " +
            "section, checking whether it is still good law, and finding " +
            "the official source before quoting it. Returns the section " +
            "text only with include: body.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-statutes/get-statute-section-metadata",
        categories: ["legal-research"],
        notes: [
            "include: body returns the full text too, 2 credits for the " +
            "call.",
            "Passing a citation instead of an actId adds 1 credit, kept " +
            "even when the rest of the call is free.",
            "For many sections at once, the bulk endpoint costs the same " +
            "per section in one call for up to 50 ids. Metadata alone " +
            "carries no text: the section text endpoint has it.",
        ],
    },
    request: { method: "GET", path: "/us/statutes/section/{act_id}" },
    input: {
        schema: {
            pathParams: zActIdPathParams,
            queryParams: z.object({
                full: z.boolean().optional().describe(
                    "Return every list entry and the whole history. By " +
                        "default long lists stop at 50 entries and history " +
                        "at 4,000 characters; responseBounds names each " +
                        "cut. Same price.",
                ),
                include: z.literal("body").optional().describe(
                    "'body' also returns the section's full text, 2 " +
                        "credits for the call. For a format, a pinpoint or " +
                        "a past date use the section text endpoint.",
                ),
            }).strict(),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                call: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "section",
                    description: "1 when Vaquill charged the call, 0 when " +
                        "it refunded it",
                },
                body: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "full text",
                    description: "1 with include=body",
                },
                lookup: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    consumes: { credit: "default", amount: 1 },
                    label: "citation lookup",
                    description: "1 when act_id is a citation rather than " +
                        "an actId; kept even when the rest of the call is " +
                        "free",
                },
            },
        },
        /** Both add-ons are read off the request, so the estimate and the
         *  settle count the same thing. */
        estimate: ({ data }) => {
            const cited = !/^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/
                .test(data.input.pathParams?.act_id ?? "");
            const body = data.input.queryParams?.include === "body";
            return {
                counts: {
                    call: 1,
                    ...(body ? { body: 1 } : {}),
                    ...(cited ? { lookup: 1 } : {}),
                },
            };
        },
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const cited = !/^[A-Za-z0-9][A-Za-z0-9.-]*_[A-Za-z0-9._-]+$/
                .test(data.input.pathParams?.act_id ?? "");
            const body = data.input.queryParams?.include === "body";
            return {
                counts: {
                    call: paid ? 1 : 0,
                    ...(paid && body ? { body: 1 } : {}),
                    ...(paid && cited ? { lookup: 1 } : {}),
                },
            };
        },
    },
});
