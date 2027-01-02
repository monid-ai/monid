import { z } from "zod";
import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zUsersBatchBody } from "./schema/inputs.ts";

/** POST /v1/users/batch — Get up to 100 X profiles by handle or user id in one call. */
export default defineEndpoint({
    meta: {
        displayName: "Get X Profiles in Bulk",
        summary: "Get up to 100 X profiles by handle or user id in one call.",
        description:
            "Up to 100 public X profiles in one call, by `handles` or by " +
            "numeric `ids`, in input order, with bio, location, website, " +
            "verification and follower counts. Accounts that are not there " +
            "are listed in `errors` with the reason (suspended, " +
            "deactivated, nonexistent) and cost nothing. Suited to " +
            "enriching a list of accounts and to checking which accounts " +
            "still exist.",
        docsUrl: "https://xdataapi.io/docs/batch",
        notes: [
            "Send exactly one of `handles` and `ids`.",
        ],
    },
    request: { method: "POST", path: "/users/batch" },
    input: {
        schema: {
            body: z.union([
                zUsersBatchBody.omit({ ids: true }).required({ handles: true }),
                zUsersBatchBody.omit({ handles: true }).required({ ids: true }),
            ]).describe("Exactly one of handles and ids."),
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.RESULT,
            label: "profiles",
            description: "profiles returned",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: {
                RESULT: "ids" in data.input.body
                    ? data.input.body.ids.length
                    : data.input.body.handles.length,
            },
        }),
    },
});
