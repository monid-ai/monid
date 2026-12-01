import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSandboxPathParams } from "../../schema/common.ts";
import { zWriteFileBody } from "./schema/inputs.ts";

/**
 * /write-sandbox-file — write one chunk of a file in an owned sandbox
 * (`POST /run-cloud/sandboxes/{sandboxId}/fs`, `op: "write"`), a
 * USES binding.
 *
 * run.cloud reports a file error (no such file, a directory, permission
 * denied) as a 2xx whose body is `{error}`. The start gives it the
 * status it means, so it settles as a provider error at zero usage. Its
 * source is the same as /read-sandbox-file's and interns to one fnTable entry.
 */
export default defineEndpoint({
    meta: {
        displayName: "Write File to Sandbox",
        summary:
            "Write up to 512 KiB of base64 content to a file in one of your sandboxes.",
        description:
            "Write a file, or one chunk of it, in one of YOUR running " +
            "sandboxes. `content` is the bytes, base64-encoded, at most " +
            "512 KiB per call. Without `offset` the file is replaced; to " +
            "write a larger file, send the first chunk without `offset`, " +
            "then each next chunk with `offset` set to the `next_offset` the " +
            "last call returned. Missing parent directories are created. " +
            "Set `mode` (decimal: 493 is 0755) to make a script executable.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
        notes: [
            "A path the sandbox cannot write (for example under /proc) " +
            "answers 422; a permission error answers 403.",
        ],
    },
    endpoint: "/write-sandbox-file",
    request: {
        method: "POST",
        path: "/run-cloud/sandboxes/{sandboxId}/fs",
    },
    input: {
        schema: { pathParams: zSandboxPathParams, body: zWriteFileBody },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            // run.cloud empties the file before every write unless told
            // not to, offset or not: a chunk at an offset keeps the bytes
            // before it unless the caller asks otherwise
            body: utils.json.merge(
                data.input.body ?? {},
                utils.json.optionalGet(data.input.body ?? {}, "$.offset") !==
                        undefined &&
                    utils.json.optionalGet(
                            data.input.body ?? {},
                            "$.truncate",
                        ) ===
                        undefined
                    ? { op: "write", truncate: false }
                    : { op: "write" },
            ),
        }),
    },
    timeouts: { requestMs: 60_000, runMs: 70_000 },
    resources: {
        uses: [{
            id: "runcloud/sandbox",
            key: "$.pathParams.sandboxId",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            // run.cloud takes at most 512 KiB per write chunk (413
            // upstream): refuse a larger decoded payload before the wire
            const content = utils.json.optionalGet(
                data.input.body ?? {},
                "$.content",
            );
            if (typeof content === "string") {
                const padding = content.endsWith("==")
                    ? 2
                    : content.endsWith("=")
                    ? 1
                    : 0;
                if (content.length / 4 * 3 - padding > 524_288) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 413,
                        output: {
                            error: "content decodes to more than 524288 " +
                                "bytes; write it in 512 KiB chunks",
                        },
                    };
                }
            }
            const res = await utils.request();
            // run.cloud answers a file error with a 2xx `{error}` body;
            // give it the status it means so it settles as an error
            const error = utils.json.optionalGet(res.body, "$.error");
            if (
                res.status >= 200 && res.status < 300 &&
                typeof error === "string"
            ) {
                const text = error.toLowerCase();
                const status = text.includes("no such file")
                    ? 404
                    : text.includes("permission denied") ||
                            text.includes("operation not permitted")
                    ? 403
                    : 422;
                return {
                    kind: "COMPLETED",
                    httpStatus: status,
                    providerHttpStatus: res.status,
                    output: res.body,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
