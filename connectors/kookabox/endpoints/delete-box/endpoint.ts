import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";

/**
 * `DELETE /v1/boxes/{id}`, the resource's RELEASES anchor. A LOCAL
 * acknowledgement, as Tilion's Close Browser: the host deletes the box once,
 * through the resource's `release` op, which reads the final cost first.
 */
export default defineEndpoint({
    meta: {
        displayName: "Delete Box",
        summary: "Delete a box and every file in it.",
        description:
            "Delete a box you own, with every file in it, and stop its " +
            "billing. This can't be undone: read what you need first.",
        docsUrl: "https://docs.kookabox.dev/api-reference/boxes/delete",
    },
    endpoint: "/delete-box",
    request: { method: "DELETE", path: "/v1/boxes/{box_id}" },
    input: { schema: { pathParams: zBoxPathParams } },
    resources: {
        releases: [{ id: "kookabox/box", key: "$.pathParams.box_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        // deno-lint-ignore require-await
        start: async ({ data }) => ({
            kind: "COMPLETED",
            httpStatus: 202,
            output: {
                box_id: (data.input.pathParams as Record<string, string>)
                    .box_id,
                status: "delete_requested",
            },
        }),
    },
});
