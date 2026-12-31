import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";
import { zWriteFileBody } from "./schema/inputs.ts";

/**
 * KookaBox's own upload takes the file's raw bytes as the body, and the
 * engine's transport sends JSON only. So this writes through the command call.
 * The content is one single-quoted shell word, in which nothing has a meaning
 * but the closing quote, and those are escaped. The path travels as an
 * environment variable. The shell takes a command of at most 128 KiB, which
 * 30,000 characters stay under, quotes and UTF-8 included.
 */
export default defineEndpoint({
    meta: {
        displayName: "Write File",
        summary: "Write a file in a box.",
        description:
            "Write a text or base64 file in a box, replacing what was there " +
            "or adding to its end. Wakes a sleeping box. Check `written`: " +
            "when it is false, `message` says why.",
        docsUrl: "https://docs.kookabox.dev/api-reference/boxes/exec",
    },
    endpoint: "/write-file",
    request: { method: "POST", path: "/v1/boxes/{box_id}/exec" },
    input: {
        schema: { pathParams: zBoxPathParams, body: zWriteFileBody },
        toRequest: ({ data }) => {
            const body = data.input.body as Record<string, Json>;
            const decode = body.encoding === "base64" ? " | base64 -d" : "";
            const into = body.append === true ? " >> " : " > ";
            const content = String(body.content).split("'").join("'\\''");
            return {
                ...data.input,
                body: {
                    command: 'set -e; case "$MONID_PATH" in /*) ;; ' +
                        '*) MONID_PATH="/workspace/$MONID_PATH";; esac; ' +
                        'mkdir -p "$(dirname "$MONID_PATH")"; ' +
                        "printf %s '" + content + "'" + decode + into +
                        '"$MONID_PATH"; stat -c %s "$MONID_PATH"',
                    env: { MONID_PATH: body.path },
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
            const exit = $.optionalNum(data.output, "$.exit_code");
            if (exit !== 0) {
                return {
                    written: false,
                    message: $.optionalStr(data.output, "$.stderr") ??
                        "The file could not be written.",
                } as Json;
            }
            return {
                written: true,
                size: Number($.optionalStr(data.output, "$.stdout")),
            } as Json;
        },
    },
});
