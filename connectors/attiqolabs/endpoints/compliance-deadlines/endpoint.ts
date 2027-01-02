import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { attiqoEstimate, attiqoEvidence } from "../../schema/receipt.ts";
import { zComplianceDeadlinesBody } from "./schema/inputs.ts";

export default defineEndpoint({
    meta: {
        displayName: "Indian Compliance Deadlines",
        summary:
            "Static Indian statutory recurring tax and filing calendar (GST, TDS, TCS Form 27EQ, advance tax, ROC).",
        description:
            "Returns recurring statutory Indian tax and corporate filing deadlines by month (YYYY-MM) " +
            "and optional category, including GSTR-1, GSTR-3B, GSTR-9/9C, TDS, TCS Form 27EQ, advance tax, " +
            "and ROC/MCA dates, plus Indian fiscal year calculations for a given ISO date. " +
            "Scope limit: backed by a static statutory rule calendar (`verification_level: 'structural'`, " +
            "`extensions_applied: false`). It does NOT automatically detect ad-hoc CBDT/CBIC/MCA deadline extensions.",
        docsUrl: "https://attiqo-store.pages.dev/docs",
        categories: ["government-data"],
        notes: [
            "25 INR paise per charged call; 0 paise on invalid input or non-2xx errors.",
            "Static statutory calendar (`extensions_applied: false`); verify ad-hoc government extensions against official notices.",
        ],
    },
    endpoint: "/compliance-deadlines",
    request: { method: "POST", path: "/v1/run/in.compliance.deadlines" },
    input: { schema: { body: zComplianceDeadlinesBody } },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            consumes: { credit: "default", amount: 25 },
            label: "charged call",
            description: "1 when charged_paise > 0, 0 otherwise.",
        },
        estimate: attiqoEstimate,
        evidence: attiqoEvidence,
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.http({
                method: "POST",
                path: "/v1/run/in.compliance.deadlines",
                headers: { "Idempotency-Key": data.run.runId },
                body: {
                    version: 1,
                    max_price_paise: 25,
                    payload: data.input.body ?? {},
                },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
