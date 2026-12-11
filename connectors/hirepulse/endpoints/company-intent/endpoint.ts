import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zDomainBody } from "../../schema/domain.ts";

/**
 * `POST /company-intent`: hiring-intent score for one company domain.
 *
 * BILLED PER RESULT WITH DATA: $0.01 when `status` is `ok`. The other
 * documented statuses (`no_open_jobs`, `unreachable`, `not_found`) are
 * free, so the evidence counts 1 or 0 from the body.
 */
export default defineEndpoint({
    meta: {
        displayName: "Company Hiring Intent",
        summary:
            "Hiring-intent score (0-100) for a company domain from its public job board.",
        description: "Hiring-intent score from 0 to 100 for one company " +
            "domain, from its public ATS job board. Returns hiring status, " +
            "open roles, remote roles, roles posted in the last 30 days, a " +
            "function breakdown and the technologies named in postings. " +
            "It is a heuristic signal, not confirmed buying intent. Use it " +
            "to rank accounts by hiring activity. A domain with no board or " +
            "no open jobs answers `not_found` or `no_open_jobs` and costs " +
            "nothing.",
        docsUrl: "https://api.gethirepulse.xyz/openapi.json",
        categories: ["company-enrichment", "jobs"],
    },
    request: { method: "POST", path: "/company-intent" },
    input: { schema: { body: zDomainBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 0.01 },
            label: "company with data",
            description: "a result with status ok",
        },
        estimate: () => ({ counts: { RESULT: 1 } }),
        /** One RESULT only when HirePulse charged (`status` is `ok`). The
         *  key is omitted otherwise, so a free answer has empty evidence. */
        evidence: ({ data, utils }) => ({
            counts: {
                ...(utils.json.optionalGet(data.output, "$.status") === "ok"
                    ? { RESULT: 1 }
                    : {}),
            },
        }),
    },
});
