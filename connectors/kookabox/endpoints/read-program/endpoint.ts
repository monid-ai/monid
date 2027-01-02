import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zReadProgramPathParams,
    zReadProgramQueryParams,
} from "./schema/inputs.ts";

/**
 * `GET /v1/boxes/{id}/programs/{program}/output` answers one JSON object per
 * line. `fromResponse` joins them into one object.
 */
export default defineEndpoint({
    meta: {
        displayName: "Read Program",
        summary: "Read a background program's output and whether it ended.",
        description:
            "Read what a program from Start Program has written. `status` is " +
            "`running` or `ended`, then with `exit_code`. Send the returned " +
            "`cursor` back to get only what is new. The box must be running: " +
            "reading does not wake it.",
        docsUrl: "https://docs.kookabox.dev/api-reference/programs/output",
        notes: [
            "Up to 2 MB of output is kept. `skipped_bytes` says how much " +
            "older output is gone.",
        ],
    },
    endpoint: "/read-program",
    request: {
        method: "GET",
        path: "/v1/boxes/{box_id}/programs/{program_id}/output",
    },
    input: {
        schema: {
            pathParams: zReadProgramPathParams,
            queryParams: zReadProgramQueryParams,
        },
    },
    resources: {
        uses: [{ id: "kookabox/box", key: "$.pathParams.box_id" }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    output: {
        fromResponse: ({ data }) => {
            if (typeof data.output !== "string") {
                throw new Error("kookabox sent no lines of output");
            }
            const lines = data.output.split("\n").filter((line) =>
                line.trim() !== ""
            ).map((line) => JSON.parse(line));
            let stdout = "";
            let stderr = "";
            let skipped = 0;
            let cursor = data.input.queryParams?.cursor ?? null;
            let status = "incomplete";
            let exitCode = null;
            let endedBy = null;
            for (const line of lines) {
                if (line.cursor !== undefined) cursor = line.cursor;
                if (line.type === "stdout") stdout += line.data;
                if (line.type === "stderr") stderr += line.data;
                if (line.type === "skipped") skipped += line.bytes;
                if (line.type === "more") status = "running";
                if (line.type === "end") {
                    status = "ended";
                    exitCode = line.exit_code;
                    endedBy = line.ended_by;
                }
            }
            return {
                status,
                exit_code: exitCode,
                ended_by: endedBy,
                stdout,
                stderr,
                skipped_bytes: skipped,
                cursor,
            };
        },
    },
});
