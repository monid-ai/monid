import { z } from "zod";
import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCourtId } from "../../schema/case-law.ts";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/courts/{court_id}`: one court, and what is held for it.
 *
 * FREE upstream (rate-limited, not metered).
 */
export default defineEndpoint({
    meta: {
        displayName: "Get US Court",
        summary: "Get one US court by its id, and what is held for it.",
        description:
            "One court by courtId: name, citation abbreviation, system, " +
            "level, state, parent court, website, start and end dates, and " +
            "whether it still sits. Supports coverage: how many decisions " +
            "are held, the first and last year, and the newest decision " +
            "date.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/get-a-us-court",
        categories: ["legal-research"],
        notes: [
            "To list the court's cases, pass courtId to the cases list.",
        ],
    },
    request: { method: "GET", path: "/us/courts/{court_id}" },
    input: {
        schema: {
            pathParams: z.object({ court_id: zCourtId }).strict(),
            queryParams: zInput,
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
