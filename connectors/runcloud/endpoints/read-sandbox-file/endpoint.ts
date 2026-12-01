import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zSandboxPathParams } from "../../schema/common.ts";
import { zReadFileBody } from "./schema/inputs.ts";

/**
 * /read-sandbox-file — read one chunk of a file in an owned sandbox
 * (`POST /run-cloud/sandboxes/{sandboxId}/fs`, `op: "read"`), a
 * READS binding.
 *
 * run.cloud reports a file error (no such file, a directory, permission
 * denied) as a 2xx whose body is `{error}`. The start gives it the
 * status it means, so it settles as a provider error at zero usage. Its
 * source is the same as /write-sandbox-file's and interns to one fnTable entry.
 */
/** Always send `length`: without it run.cloud ignores `offset` and returns
 *  the whole file, with no 512 KiB cap. */
const shape = zReadFileBody.shape;
export const zReadFileBinding = zReadFileBody.extend({
    length: shape.length.unwrap().describe(
        "How many bytes to read (default and maximum 524288, 512 KiB).",
    ).default(524_288),
});

export default defineEndpoint({
    meta: {
        displayName: "Read File from Sandbox",
        summary:
            "Read up to 512 KiB of a file in one of your sandboxes, base64-encoded.",
        description:
            "Read a file, or one chunk of it, from one of YOUR running " +
            "sandboxes. Returns `content` (the bytes, base64-encoded), " +
            "`size` (the whole file's size), `next_offset` and `eof`. One " +
            "call reads at most 512 KiB; for a larger file, call again with " +
            "`offset` set to `next_offset` until `eof` is true. For a short " +
            "text file, /run-sandbox-command with `cat` is simpler.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
        notes: [
            "A missing file answers 404, a directory 422, and a file the " +
            "sandbox user cannot read 403.",
            "`eof` is absent when the read stopped before the end of the " +
            "file; `next_offset` is then where the next read starts.",
        ],
    },
    endpoint: "/read-sandbox-file",
    request: {
        method: "POST",
        path: "/run-cloud/sandboxes/{sandboxId}/fs",
    },
    input: {
        schema: { pathParams: zSandboxPathParams, body: zReadFileBinding },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, { op: "read" }),
        }),
    },
    timeouts: { requestMs: 60_000, runMs: 70_000 },
    resources: {
        reads: [{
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
