import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zCreateSandboxBody } from "./schema/inputs.ts";

/**
 * /create-sandbox — create a microVM sandbox (upstream
 * `POST /run-cloud/sandboxes`), the PROVISIONS anchor of
 * `runcloud/sandbox`.
 *
 * ASYNC, so a sandbox that exists always ends up owned or destroyed:
 * - Every create carries the reserved tag `monid.run=<runId>` (callers
 *   cannot set `monid.` keys; outputs and the stored record never show
 *   it). The start first lists by that tag: a retry of an uncertain start
 *   finds the sandbox its earlier attempt made and continues with it,
 *   without the workspace bound and without a second create.
 * - Otherwise start sends `wait: false` under
 *   `Idempotency-Key: {runId}:create`, so run.cloud answers at once (202,
 *   or 200 with the same sandbox when the key replays) and the edge's
 *   ~125 s request limit never cuts a create that run.cloud has admitted.
 *   An uncertain answer (408, 409 `sandbox_create_in_progress`, any 5xx
 *   such as the edge's 524, a lost call, or a 2xx without an id) THROWS:
 *   the attempt fails retriably, and the retry finds the sandbox by its
 *   run tag or replays the key. A refusal (any other 4xx) created nothing
 *   and ends the run as data.
 * - poll reads the sandbox until it runs, then COMPLETES with the GET body
 *   (it carries the tags, which the create answer omits); the seed
 *   provisions it from that body. A sandbox that ends instead of running
 *   (including a key replay of a sandbox that has already ended) is
 *   destroyed and settles as an error: nothing is provisioned, so an ended
 *   sandbox is never owned again.
 * - stop (the run's time is up, at most 30 minutes, which also bounds an
 *   image build) destroys the pending sandbox; with no id from the start it
 *   destroys what the run tag finds, and never POSTs the key again. If the
 *   destroy cannot be confirmed it answers UNRESOLVED, so the host goes to
 *   look. A host or ops sweep can also destroy any `monid.run`-tagged
 *   sandbox that no workspace owns.
 * A repeat provision of the same sandbox is an upsert keyed by
 * `(resource, externalId)` on the host, so it never owns it twice.
 *
 * Before a create the start refuses more than 32 tags and holds each
 * workspace to 10 owned sandboxes and 16 reserved vCPUs. It is a SOFT
 * limit: it counts provisioned rows only, so creates running at the same
 * time can pass it together; strict admission needs the host. The run.cloud
 * account behind this provider is shared by every workspace, and a refusal
 * for its own limits (402, 429) is reported without those limits.
 *
 * `idlePauseSeconds: 0` and `onTimeout: "destroy"` are fixed on the wire
 * (the vendor default parks a sandbox at its timeout instead), and the
 * lifetime is required: 10 minutes by default, 23 hours at most, so a
 * forgotten sandbox ends on its own.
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
            "(`milli_cpu`) and memory (`mem_mb`), disk, `timeout_seconds`, " +
            "`created_at` and `tags`. The sandbox is an owned resource billed per " +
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
            "A workspace holds about 10 sandboxes and 16 reserved vCPUs at " +
            "a time (a soft limit; creates sent at the same moment can " +
            "pass it together); destroy one to make room. More than 32 " +
            "tags is refused.",
            "Creation waits at most 30 minutes for the image and the boot; " +
            "a sandbox not running by then is destroyed.",
        ],
    },
    endpoint: "/create-sandbox",
    request: { method: "POST", path: "/run-cloud/sandboxes" },
    input: {
        schema: { body: zCreateSandboxBinding },
    },
    // each call answers at once; the run waits for the image build and the
    // boot by polling, at most 30 minutes
    timeouts: { requestMs: 30_000, runMs: 1_800_000, pollMs: 2_000 },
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
                    ["tags", "$.tags"],
                ].map(([key, path]) => [
                    key,
                    key === "tags"
                        ? $.omit($.optionalGet(data.output, path) ?? null, [
                            "monid.run",
                        ])
                        : $.optionalGet(data.output, path),
                ])
                    .filter(([key, value]) =>
                        key === "milliCpu" || key === "memMb" ||
                            key === "timeoutSeconds"
                            ? typeof value === "number"
                            : key === "tags"
                            ? typeof value === "object" && value !== null &&
                                !Array.isArray(value)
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
            const $ = utils.json;
            const body = data.input.body ?? {};
            const tags = $.optionalGet(body, "$.tags");
            if (
                typeof tags === "object" && tags !== null &&
                Object.keys(tags).length > 32
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 400,
                    output: { error: "tags may contain at most 32 entries" },
                };
            }
            // A retry of an uncertain start finds the sandbox its earlier
            // attempt made by the run tag, and continues with it: the
            // workspace bound below is for a create that has not happened.
            const runTag = data.run.runId;
            const found = await utils.http({
                method: "GET",
                path: "/run-cloud/sandboxes",
                queryParams: { tag: "monid.run:" + runTag, limit: "10" },
            });
            if (found.status < 200 || found.status >= 300) {
                throw new Error(
                    "run.cloud list by run tag answered " + found.status +
                        ": cannot tell whether this run made a sandbox",
                );
            }
            const earlier = $.optionalGet(found.body, "$.items[0].id");
            if (typeof earlier === "string" && earlier !== "") {
                return {
                    kind: "RUNNING",
                    pollAfterMs: 1_000,
                    state: { externalRunId: earlier, stage: "starting" },
                };
            }
            const sizes = [
                ["s-0.125", 125],
                ["s-0.25", 250],
                ["s-0.5", 500],
                ["s-1", 1_000],
                ["s-2", 2_000],
                ["s-4", 4_000],
                ["s-8", 8_000],
            ].filter(([size]) => size === $.optionalGet(body, "$.size"))
                .map(([, milli]) => Number(milli));
            const owned = await utils.resources.owned({
                resource: "runcloud/sandbox",
            });
            const heldMilliCpu = owned
                .map((row) => $.optionalGet(row.data, "$.milliCpu"))
                .map((milli) => typeof milli === "number" ? milli : 0)
                .reduce((sum, milli) => sum + milli, 0);
            if (
                owned.length >= 10 ||
                heldMilliCpu + (sizes[0] ?? 125) > 16_000
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 429,
                    output: {
                        code: "workspace_sandbox_limit",
                        error: "this workspace already holds " +
                            owned.length + " sandboxes and " +
                            heldMilliCpu / 1000 + " vCPUs; the limit is " +
                            "10 sandboxes and 16 vCPUs. Destroy one first.",
                    },
                };
            }
            const res = await utils.request({
                headers: { "Idempotency-Key": data.run.runId + ":create" },
                // the lifetime knobs are fixed, and the run tag lets a retry
                // and the stop find this sandbox without the create answer
                body: $.merge(body, {
                    idlePauseSeconds: 0,
                    onTimeout: "destroy",
                    wait: false,
                    tags: { "monid.run": runTag },
                }),
            });
            const id = $.optionalGet(res.body, "$.id");
            const code = $.optionalGet(res.body, "$.code");
            if (
                res.status === 408 || res.status >= 500 ||
                (res.status === 409 && code === "sandbox_create_in_progress") ||
                (res.status >= 200 && res.status < 300 &&
                    (typeof id !== "string" || id === ""))
            ) {
                // run.cloud may have admitted the sandbox: fail the attempt
                // so the retry, under the same key, is answered with it
                throw new Error(
                    "run.cloud create answered " + res.status +
                        ": the sandbox may exist; retry under the same key",
                );
            }
            if (res.status === 402 || res.status === 429) {
                // the shared account's own limits are not the caller's
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status === 402 ? 503 : 429,
                    providerHttpStatus: res.status,
                    output: {
                        code: "capacity_unavailable",
                        error: "run.cloud cannot start another sandbox " +
                            "right now; try again later",
                    },
                };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: $.pick(res.body, ["$.error", "$.code"]),
                };
            }
            return {
                kind: "RUNNING",
                pollAfterMs: 1_000,
                state: { externalRunId: String(id), stage: "starting" },
            };
        },
        poll: async ({ data, utils }) => {
            const $ = utils.json;
            const id = String(data.lifecycle.state.externalRunId);
            const path = "/run-cloud/sandboxes/" + encodeURIComponent(id);
            const res = await utils.http({ method: "GET", path })
                .catch(() => ({ status: 0, body: null }));
            // a 404 for a sandbox this run created may be a passing fault
            // of the read: never settle on it; the destroy below decides
            if (res.status !== 404 && (res.status < 200 || res.status >= 300)) {
                // a flaky or lost read decides nothing: read again
                return { kind: "RUNNING", pollAfterMs: 2_000 };
            }
            const state = res.status === 404
                ? "not found"
                : $.optionalGet(res.body, "$.state");
            if (state === "running") {
                return { kind: "COMPLETED", httpStatus: 201, output: res.body };
            }
            if (
                state === "pending" || state === "starting" ||
                state === "building_image"
            ) {
                return { kind: "RUNNING", pollAfterMs: 2_000 };
            }
            // it ended (or a replay found it ended) instead of running:
            // never own it, and make sure it is gone before settling; a
            // destroy that does not confirm is tried again on the next tick
            // (and by stop when the run's time is up)
            const gone = await utils.http({ method: "DELETE", path })
                .then((del) =>
                    (del.status >= 200 && del.status < 300) ||
                    del.status === 404
                )
                .catch(() => false);
            if (!gone) return { kind: "RUNNING", pollAfterMs: 2_000 };
            return {
                kind: "COMPLETED",
                httpStatus: 502,
                output: {
                    code: "sandbox_start_failed",
                    error: "the sandbox did not start (state " +
                        String(state) + ")",
                },
            };
        },
        stop: async ({ data, utils }) => {
            const $ = utils.json;
            const known = data.lifecycle.state.externalRunId;
            // Without an id from the start, the run tag finds what this run
            // made. Never a second POST under the idempotency key: that
            // could create the sandbox this stop is cleaning up.
            const found = known !== undefined ? undefined : await utils.http({
                method: "GET",
                path: "/run-cloud/sandboxes",
                queryParams: {
                    tag: "monid.run:" + data.run.runId,
                    limit: "10",
                },
            }).catch(() => ({ status: 0, body: null }));
            if (
                found !== undefined &&
                (found.status < 200 || found.status >= 300)
            ) {
                return {
                    kind: "UNRESOLVED",
                    reason: "run.cloud list by run tag answered " +
                        found.status + ": a sandbox of run " +
                        data.run.runId + " may exist",
                };
            }
            const items = found === undefined
                ? []
                : $.optionalGet(found.body, "$.items");
            const ids = known !== undefined
                ? [known]
                : (Array.isArray(items) ? items : [])
                    .filter((item) =>
                        $.optionalGet(item, "$.state") !== "destroyed"
                    )
                    .map((item) => String($.get(item, "$.id")));
            if (ids.length === 0) return undefined;
            const statuses = await Promise.all(ids.map((id) =>
                utils.http({
                    method: "DELETE",
                    path: "/run-cloud/sandboxes/" + encodeURIComponent(id),
                }).then((res) => res.status).catch(() => 0)
            ));
            const refused = statuses.filter((status) =>
                !((status >= 200 && status < 300) || status === 404)
            );
            if (refused.length === 0) {
                return {
                    kind: "COMPLETED",
                    httpStatus: 504,
                    output: {
                        code: "sandbox_start_timed_out",
                        error: "the sandbox did not start in time and was " +
                            "destroyed",
                    },
                };
            }
            return {
                kind: "UNRESOLVED",
                reason: "run.cloud sandbox " + ids.join(", ") +
                    " may still exist: destroy answered " +
                    refused.map((status) =>
                        status === 0 ? "nothing" : String(status)
                    ).join(", "),
            };
        },
    },
});
