import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";
import { zReadFileBody } from "./schema/inputs.ts";

/**
 * KookaBox's own download answers the file's raw bytes. The engine would decode
 * a JSON file into an object and break one that isn't text, so this reads
 * through the command call. The path travels as an environment variable and
 * never becomes part of the command.
 */
export default defineEndpoint({
    meta: {
        displayName: "Read File",
        summary: "Read a file from a box.",
        description:
            "Read a text or base64 file from a box, from its start. Wakes a " +
            "sleeping box. `size` is the whole file's size in bytes, and " +
            "`truncated` says whether there is more. When `found` is false, " +
            "`message` says why.",
        docsUrl: "https://docs.kookabox.dev/api-reference/boxes/exec",
    },
    endpoint: "/read-file",
    request: { method: "POST", path: "/v1/boxes/{box_id}/exec" },
    input: {
        schema: {
            pathParams: zBoxPathParams,
            body: zReadFileBody.extend({
                max_bytes: zReadFileBody.shape.max_bytes.unwrap().default(
                    100_000,
                ),
            }),
        },
        toRequest: ({ data }) => {
            const body = data.input.body as Record<string, Json>;
            const encode = body.encoding === "base64" ? " | base64 -w0" : "";
            return {
                ...data.input,
                body: {
                    // the sizes go to stderr, the content to stdout
                    command: 'case "$MONID_PATH" in /*) ;; ' +
                        '*) MONID_PATH="/workspace/$MONID_PATH";; esac; ' +
                        'if [ ! -f "$MONID_PATH" ] || ' +
                        '[ ! -r "$MONID_PATH" ]; then ' +
                        'echo "There is no readable file at this path." >&2; ' +
                        "exit 1; fi; " +
                        'echo "$MONID_MAX $(stat -Lc %s "$MONID_PATH")" >&2; ' +
                        'head -c "$MONID_MAX" "$MONID_PATH"' + encode,
                    env: {
                        MONID_PATH: body.path,
                        MONID_MAX: String(body.max_bytes),
                    },
                },
            };
        },
    },
    resources: {
        uses: [{ id: "kookabox/box", key: "$.pathParams.box_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        fromResponse: ({ data, utils }) => {
            const $ = utils.json;
            const stderr = $.optionalStr(data.output, "$.stderr") ?? "";
            if ($.optionalNum(data.output, "$.exit_code") !== 0) {
                return { found: false, message: stderr.trim() } as Json;
            }
            const [max, size] = stderr.trim().split(" ").map(Number);
            return {
                found: true,
                content: $.optionalStr(data.output, "$.stdout") ?? "",
                size,
                truncated: size > max,
            } as Json;
        },
    },
});
