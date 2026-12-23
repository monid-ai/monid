import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zInput } from "./schema/inputs.ts";

/**
 * `GET /us/courts`: the court registry.
 *
 * FREE upstream (rate-limited, not metered).
 */
export default defineEndpoint({
    meta: {
        displayName: "List US Courts",
        summary: "List US courts with their ids, level, system and state.",
        description:
            "Find the courtId that every case, docket and judge filter " +
            "takes. Returns each court's name, short name, citation " +
            "abbreviation, system, level, state, parent court and whether " +
            "it still sits, and on request how many decisions are held for " +
            "it. Covers federal, state, territorial, tribal and military " +
            "courts, and bodies such as attorneys general and agencies.",
        docsUrl:
            "https://www.vaquill.ai/docs/api-reference/us-courts-and-judges/list-us-courts",
        categories: ["legal-research"],
    },
    request: { method: "GET", path: "/us/courts" },
    input: { schema: { queryParams: zInput } },
    usage: { model: { kind: UsageModelKind.FREE } },
});
