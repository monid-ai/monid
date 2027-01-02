import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";

export default defineEndpoint({
    meta: {
        displayName: "Get Box",
        summary: "Read a box's status, size, links and cost.",
        description:
            "Read one box you own: whether it is running or sleeping, its " +
            "size, its preview link, whether its packages are installed, and " +
            "`cost_so_far` in Australian dollars. Does not wake the box.",
        docsUrl: "https://docs.kookabox.dev/api-reference/boxes/get",
    },
    endpoint: "/get-box",
    request: { method: "GET", path: "/v1/boxes/{box_id}" },
    input: { schema: { pathParams: zBoxPathParams } },
    resources: {
        reads: [{ id: "kookabox/box", key: "$.pathParams.box_id" }],
    },
    output: {
        // only the box's own fields: KookaBox also names the account's owner
        // (`created_by`), and may add more about the account later
        fromResponse: ({ data }) => {
            const box = data.output as Record<string, Json>;
            const kept: Record<string, Json> = {};
            for (
                const key of [
                    "id",
                    "status",
                    "name",
                    "image",
                    "image_version",
                    "resources",
                    "packages",
                    "created_at",
                    "sleep_after_seconds",
                    "slept_at",
                    "programs_saved",
                    "start_command",
                    "stopped_for",
                    "price_per_hour",
                    "cost_so_far",
                    "preview_url_template",
                    "private_previews",
                    "preview_key",
                    "network",
                    "warnings",
                ]
            ) {
                if (box[key] !== undefined) kept[key] = box[key];
            }
            return kept;
        },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
