import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zCaseId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/cases/{case_id}/statutes`: the statutes, regulations and rules
 * one case cites.
 *
 * 1 credit a page, an empty page included, once Vaquill has checked the
 * whole case. An unfinished check (`coverage.complete: false`) is refunded
 * (live 2026-12-13: two ordinary cases took 6-7 s, *Roe v. Wade* never
 * finished in five tries of 22 s), so the line is metered: 1 for a checked
 * page, 0 for an unfinished one.
 */
export default defineEndpoint({
    meta: {
        displayName: "Statutes Cited by Case",
        summary: "List the statutes, regulations and rules a US court case " +
            "cites.",
        description:
            "Each row carries the citation, how often the case mentions it, " +
            "the pinpoints as printed, and the actId of the section when " +
            "the citation matched exactly one (null otherwise). Read " +
            "coverage.complete first: false means the case was not fully " +
            "checked.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-case-law/statutes-cited-by-a-case",
        categories: ["legal-research"],
        notes: [
            "An empty page is an answer and costs the same.",
            "Free when coverage.complete is false: the case was not fully " +
            "checked, so an empty list does not mean it cites no statutes. " +
            "A long case can take about 22 seconds per try and stay " +
            "unfinished after several tries.",
            "To read a cited section, pass the row's actId to the section " +
            "text endpoint; skip a row whose actId is null.",
        ],
    },
    request: { method: "GET", path: "/us/cases/{case_id}/statutes" },
    input: {
        schema: {
            pathParams: z.object({ case_id: zCaseId }).strict(),
            queryParams: zInput,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 1 },
            label: "checked page",
            description: "one per page of a fully checked case, an empty " +
                "page included; an unfinished check is free",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        evidence: ({ data, utils }) => {
            const receipt = utils.json.optionalGet(
                data.output,
                "$.creditsConsumed",
            );
            const paid = typeof receipt === "number" && receipt > 0;
            const unfinished = utils.json.optionalGet(
                data.output,
                "$.coverage.complete",
            ) === false;
            return { counts: { RESULT: paid && !unfinished ? 1 : 0 } };
        },
    },
});
