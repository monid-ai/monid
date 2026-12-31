import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zBoxPathParams } from "../../schema/common.ts";
import { zWriteFileBody } from "./schema/inputs.ts";

/**
 * KookaBox's own upload takes the file's raw bytes as the body, and the
 * engine's transport sends JSON only. So this writes through the command call.
 * The content is one single-quoted shell word, in which nothing has a meaning
 * but the closing quote, and those are escaped. The path travels as an
 * environment variable. Base64 is decoded into a temporary file first, so
 * content that isn't valid leaves the old file as it was. The shell takes a
 * command of at most 128 KiB, which 30,000 characters stay under, quotes and
 * UTF-8 included.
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
            const into = (body.append === true ? " >> " : " > ") +
                '"$MONID_PATH"';
            const print = "printf %s '" +
                String(body.content).split("'").join("'\\''") + "'";
            const write = body.encoding === "base64"
                ? "MONID_TMP=$(mktemp); trap 'rm -f \"$MONID_TMP\"' EXIT; " +
                    print + ' | base64 -d > "$MONID_TMP"; cat "$MONID_TMP"' +
                    into
                : print + into;
            return {
                ...data.input,
                body: {
                    command: 'set -e; case "$MONID_PATH" in /*) ;; ' +
                        '*) MONID_PATH="/workspace/$MONID_PATH";; esac; ' +
                        'mkdir -p "$(dirname "$MONID_PATH")"; ' +
                        write + '; stat -Lc %s "$MONID_PATH"',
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
            // a failure after KookaBox began its answer: the file may be
            // written or not
            if (exit === undefined) {
                throw new Error("kookabox did not finish writing the file");
            }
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
