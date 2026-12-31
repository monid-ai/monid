import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zCreateBoxBody } from "./schema/inputs.ts";

const zSize = zCreateBoxBody.shape.resources.unwrap();

/** `POST /v1/boxes`, the resource's PROVISIONS anchor. */
export default defineEndpoint({
    meta: {
        displayName: "Create Box",
        summary: "Start a Linux box that bills by the second.",
        description:
            "Create an isolated Linux box and start it. Returns its id, for " +
            "the other calls, and `preview_url_template`, the https address " +
            "of a web server in the box: replace {port} with its port. Use " +
            "one box for a whole task, and Delete Box when it is done.",
        docsUrl: "https://docs.kookabox.dev/api-reference/boxes/create",
        notes: [
            "Running this SPENDS MONEY while the box is awake.",
            "Unless you choose another time, the box sleeps after 15 minutes " +
            "without use. For separate commands that keep their results in " +
            "files, 60 seconds is cheaper.",
            "Anyone with a preview link can open it, unless private_previews " +
            "is true. A browser first shows a page saying that a KookaBox " +
            "user made it.",
        ],
    },
    endpoint: "/create-box",
    request: { method: "POST", path: "/v1/boxes" },
    input: {
        schema: {
            body: zCreateBoxBody.extend({
                // sleeping by default: a forgotten box stops billing
                sleep_after_seconds: zCreateBoxBody.shape.sleep_after_seconds
                    .unwrap().default(900),
                // the limited trial's sizes; a bigger box would be refused
                // upstream as "no room", which says the wrong thing
                resources: zSize.extend({
                    cpu: zSize.shape.cpu.unwrap().max(1).optional(),
                    memory_mb: zSize.shape.memory_mb.unwrap().max(1024)
                        .optional(),
                    disk_mb: zSize.shape.disk_mb.unwrap().max(1024).optional(),
                }).describe(
                    "The size of the box: at most 1 vCPU, 1024 MB of memory " +
                        "and 1024 MB of disk. Smaller boxes cost less a second.",
                ).optional(),
            }),
        },
    },
    resources: {
        provisions: [{
            id: "kookabox/box",
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const id = $.optionalStr(data.output, "$.id");
                const createdAt = $.optionalNum(data.output, "$.created_at");
                // a box runs and bills now, so this is never "nothing made"
                if (id === undefined || createdAt === undefined) {
                    throw new Error(
                        "kookabox created a box but its id is not readable",
                    );
                }
                const name = $.optionalStr(data.output, "$.name");
                const image = $.optionalStr(data.output, "$.image");
                const cpu = $.optionalNum(data.output, "$.resources.cpu");
                const memory = $.optionalNum(
                    data.output,
                    "$.resources.memory_mb",
                );
                const preview = $.optionalStr(
                    data.output,
                    "$.preview_url_template",
                );
                return {
                    resource: "kookabox/box",
                    externalId: id,
                    identifier: name ?? id,
                    data: {
                        ...(name !== undefined ? { name } : {}),
                        ...(image !== undefined ? { image } : {}),
                        ...(cpu !== undefined ? { cpu } : {}),
                        ...(memory !== undefined ? { memory_mb: memory } : {}),
                        ...(preview !== undefined
                            ? { preview_url_template: preview }
                            : {}),
                        created_at: createdAt,
                    },
                };
            },
        }],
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
