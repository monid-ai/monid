import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCreateSandboxBody } from "./schema/inputs.ts";

/**
 * /create-sandbox — create a microVM sandbox (upstream
 * `POST /run-cloud/sandboxes`), the PROVISIONS anchor of
 * `runcloud/sandbox`.
 *
 * The create is synchronous upstream: it answers 201 with a running
 * sandbox, or 200 with the SAME sandbox when the Idempotency-Key replays.
 * The start sends `{runId}:create` as that key, so a retried activity
 * converges on the sandbox the first attempt created instead of creating
 * and paying for a second one.
 *
 * Every sandbox has a bounded life on one clock, so the resource's DAY
 * period holds all of it: `idlePauseSeconds: 0` (no idle pause, whose
 * paused time would not count toward the timeout) and
 * `onTimeout: "destroy"` (the vendor default parks the sandbox instead)
 * are fixed on the wire, and the timeout is required, 10 minutes by
 * default and at most 23 hours, so the cost record is final inside the
 * first period.
 */
const shape = zCreateSandboxBody.shape;
export const zCreateSandboxBinding = zCreateSandboxBody.extend({
    timeoutSeconds: shape.timeoutSeconds.unwrap().min(1).max(82_800)
        .describe(
            "The sandbox lifetime in seconds (default 600, at most 82800). " +
                "The sandbox is destroyed when it ends, and billing stops.",
        ).default(600),
});

export default defineEndpoint({
    meta: {
        displayName: "Create Sandbox",
        summary:
            "Create a Linux microVM sandbox; billed per second for reserved CPU and memory.",
        description:
            "Create an isolated Linux microVM sandbox and wait until " +
            "it runs. Returns the sandbox: its `id` (pass it to every other " +
            "run.cloud sandbox endpoint), `state`, `image`, reserved CPU " +
            "(`milli_cpu`) and memory (`mem_mb`), disk, `timeout_seconds` " +
            "and `created_at`. The sandbox is an owned resource billed per " +
            "second for the CPU and memory it reserves until you call " +
            "/destroy-sandbox or its timeout ends it (10 minutes by " +
            "default). Next: /run-sandbox-command to run programs in it, " +
            "/write-sandbox-file and /read-sandbox-file to move files.",
        docsUrl: "https://docs.run.cloud/sandboxes/run-sandbox",
        categories: ["code-execution"],
        notes: [
            "Running this SPENDS MONEY: $0.00000246 per vCPU-second and " +
            "$0.00000083175 per GiB-second of reserved memory, metered per " +
            "second from create until /destroy-sandbox or the timeout. CPU " +
            "and memory used above the reservation bill at the same rates.",
            "Call /destroy-sandbox as soon as you are done: billing stops " +
            "when the sandbox is destroyed.",
            "The sandbox is destroyed at its timeout, never paused or " +
            "parked: files in it are gone after that.",
            "The body is required even when every field is defaulted: send " +
            "`{}` for the smallest sandbox with a 10-minute timeout.",
        ],
    },
    endpoint: "/create-sandbox",
    request: { method: "POST", path: "/run-cloud/sandboxes" },
    input: {
        schema: { body: zCreateSandboxBinding },
        toRequest: ({ data, utils }) => ({
            ...data.input,
            body: utils.json.merge(data.input.body ?? {}, {
                idlePauseSeconds: 0,
                onTimeout: "destroy",
            }),
        }),
    },
    // a create waits for the sandbox to run; the edge in front of the API
    // ends a request near 125 s
    timeouts: { requestMs: 130_000, runMs: 150_000 },
    resources: {
        provisions: [{
            id: "runcloud/sandbox",
            /**
             * PURE, on the RAW settle body. A 2xx without a readable id is
             * never "nothing provisioned" for a create: the THROW maps to
             * PROVISION_CONSTRUCT (host alarms, run stays uncharged).
             */
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const id = $.optionalGet(data.output, "$.id");
                if (typeof id !== "string" || id === "") {
                    throw new Error(
                        "run.cloud returned success but no readable sandbox id",
                    );
                }
                const fields = [
                    ["image", "$.image"],
                    ["name", "$.name"],
                    ["createdAt", "$.created_at"],
                    ["milliCpu", "$.milli_cpu"],
                    ["memMb", "$.mem_mb"],
                    ["timeoutSeconds", "$.timeout_seconds"],
                ].map(([key, path]) => [key, $.optionalGet(data.output, path)])
                    .filter(([key, value]) =>
                        key === "milliCpu" || key === "memMb" ||
                            key === "timeoutSeconds"
                            ? typeof value === "number"
                            : typeof value === "string" && value !== ""
                    );
                return {
                    resource: "runcloud/sandbox",
                    externalId: id,
                    data: Object.fromEntries(fields),
                };
            },
        }],
    },
    // every call is free; the sandbox's CPU and memory are billed by the
    // resource's lines, never here
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            const res = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":create" },
            });
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
            };
        },
    },
});
