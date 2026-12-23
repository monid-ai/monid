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
 *   it; a run id over 256 characters, which run.cloud cannot tag, fails
 *   before any call). The start first lists by that tag: a retry of an
 *   uncertain start finds the sandbox its earlier attempt made and
 *   continues with it, without the workspace bound and without a second
 *   create. A list that is not a 2xx with an `items` array decides
 *   nothing: the attempt fails.
 * - Otherwise start sends `wait: false` under
 *   `Idempotency-Key: {runId}:create`, so run.cloud answers at once and the
 *   edge's ~125 s request limit never cuts an admitted create. An
 *   uncertain answer (401, 403, 408, a rate-limit 429, 409
 *   `sandbox_create_in_progress`, any 5xx such as the edge's 524, a lost
 *   call, or a 2xx without an id) THROWS: the attempt fails retriably, and
 *   the retry finds the sandbox by its run tag or replays the key.
 * - A refusal (402, the account-limit 429, a full fleet's 409, any other
 *   4xx, the workspace bound) settles only after a second list by the run tag shows nothing of
 *   this run left: what it finds is destroyed and confirmed by a fresh
 *   read first, else the attempt fails. run.cloud writes the tag with its
 *   ownership row, so a list during an earlier attempt's in-flight create
 *   can miss it; the stop, the sandbox's own lifetime and an ops sweep
 *   cover that case. Only an input error (400, 413, 422) passes run.cloud's
 *   text through; the account's limits and a full fleet (whose message
 *   names hosts and their health) answer `capacity_unavailable`, and any
 *   other refusal a generic `create_refused`.
 * - poll reads the sandbox until it runs, then COMPLETES with the GET body
 *   (it carries the tags, which the create answer omits); the seed
 *   provisions it from that body. A read without a state (a 404, any other
 *   non-2xx, a body with no `state`, a lost call) decides nothing. A
 *   sandbox that ends instead of running (including a key replay of a
 *   sandbox that has already ended) is destroyed, and the run settles as an
 *   error only when a fresh read shows it destroying, destroyed or failed:
 *   a DELETE answer alone is no confirmation. Nothing is provisioned, so an
 *   ended sandbox is never owned again.
 * - stop (the run's time is up, at most 30 minutes, which also bounds an
 *   image build) destroys the pending sandbox; with no id from the start it
 *   destroys what the run tag finds, and never POSTs the key again. Each
 *   destroy is confirmed by a fresh read; otherwise, or when the run-tag
 *   list cannot be read, it answers UNRESOLVED, and the host must alarm on
 *   that. A host or ops sweep can also destroy any `monid.run`-tagged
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
            const runTag = data.run.runId;
            if (runTag.length > 256) {
                // run.cloud refuses a tag value over 256 characters, so no
                // attempt could ever tag (or find) its sandbox: fail clearly,
                // before any call
                return {
                    kind: "COMPLETED",
                    httpStatus: 500,
                    output: {
                        code: "run_id_too_long",
                        error: "the host run id is longer than 256 " +
                            "characters; run.cloud cannot tag the sandbox",
                    },
                };
            }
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
            const base = "/run-cloud/sandboxes";
            // Every sandbox this run made carries the run tag. A list that is
            // not a 2xx with an `items` array decides nothing: throw.
            const listByTag = async () => {
                const res = await utils.http({
                    method: "GET",
                    path: base,
                    queryParams: { tag: "monid.run:" + runTag, limit: "10" },
                });
                const items = typeof res.body === "object" &&
                        res.body !== null && !Array.isArray(res.body)
                    ? $.optionalGet(res.body, "$.items")
                    : undefined;
                if (
                    res.status < 200 || res.status >= 300 ||
                    !Array.isArray(items)
                ) {
                    throw new Error(
                        "run.cloud list by run tag answered " + res.status +
                            " without an items list: cannot tell whether " +
                            "this run made a sandbox",
                    );
                }
                return items.map((item) => ({
                    id: String($.optionalGet(item, "$.id") ?? ""),
                    state: $.optionalGet(item, "$.state"),
                }));
            };
            // A destroy counts only when a fresh read shows the sandbox
            // ending; a DELETE answer alone (or a 404) proves nothing.
            const destroyConfirmed = async (id: string) => {
                const path = base + "/" + encodeURIComponent(id);
                await utils.http({ method: "DELETE", path }).catch(() => null);
                const read = await utils.http({ method: "GET", path })
                    .catch(() => ({ status: 0, body: null }));
                const state = read.status >= 200 && read.status < 300 &&
                        typeof read.body === "object" && read.body !== null &&
                        !Array.isArray(read.body)
                    ? $.optionalGet(read.body, "$.state")
                    : undefined;
                return state === "destroying" || state === "destroyed" ||
                    state === "failed";
            };
            // A refusal settles only once nothing this run made is left: an
            // earlier attempt's create may have gone through.
            const refuse = async (
                httpStatus: number,
                output: { code?: string; error?: string },
                providerHttpStatus?: number,
            ) => {
                const left = (await listByTag())
                    .filter((item) => item.state !== "destroyed");
                for (const item of left) {
                    if (!(await destroyConfirmed(item.id))) {
                        throw new Error(
                            "run.cloud sandbox " + item.id + " of this run " +
                                "is not confirmed destroyed yet",
                        );
                    }
                }
                return {
                    kind: "COMPLETED" as const,
                    httpStatus,
                    ...(providerHttpStatus !== undefined
                        ? { providerHttpStatus }
                        : {}),
                    output,
                };
            };
            // A retry of an uncertain start finds the sandbox its earlier
            // attempt made and continues with it: the workspace bound below
            // is for a create that has not happened.
            const earlier = (await listByTag())
                .filter((item) => item.id !== "")
                .sort((a, b) =>
                    (a.state === "destroyed" ? 1 : 0) -
                    (b.state === "destroyed" ? 1 : 0)
                )[0];
            if (earlier !== undefined) {
                return {
                    kind: "RUNNING",
                    pollAfterMs: 1_000,
                    state: { externalRunId: earlier.id, stage: "starting" },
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
                return await refuse(429, {
                    code: "workspace_sandbox_limit",
                    error: "this workspace already holds " + owned.length +
                        " sandboxes and " + heldMilliCpu / 1000 +
                        " vCPUs; the soft limit is 10 sandboxes and 16 " +
                        "vCPUs. Destroy one first.",
                });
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
            const answered = typeof res.body === "object" &&
                    res.body !== null && !Array.isArray(res.body)
                ? res.body
                : {};
            const id = $.optionalGet(answered, "$.id");
            const code = $.optionalGet(answered, "$.code");
            const message = String($.optionalGet(answered, "$.error") ?? "");
            const accountLimit = res.status === 429 &&
                message.includes("concurrent sandbox resource limit");
            if (
                res.status === 401 || res.status === 403 ||
                res.status === 408 || res.status >= 500 ||
                (res.status === 429 && !accountLimit) ||
                (res.status === 409 && code === "sandbox_create_in_progress") ||
                (res.status >= 200 && res.status < 300 &&
                    (typeof id !== "string" || id === ""))
            ) {
                // run.cloud may have admitted the sandbox, or may yet answer
                // (auth and rate limits are retried too): fail the attempt so
                // the retry finds it by the run tag or the same key
                throw new Error(
                    "run.cloud create answered " + res.status +
                        ": the sandbox may exist; retry under the same key",
                );
            }
            // a full fleet: run.cloud's message names hosts and their health
            const noCapacity = res.status === 409 &&
                (code === "sandbox_capacity_unavailable" ||
                    message.includes("scheduler: no host with capacity"));
            if (res.status === 402 || accountLimit || noCapacity) {
                // the shared account's own limits, and the fleet's state,
                // are not the caller's
                return await refuse(
                    res.status === 429 ? 429 : 503,
                    {
                        code: "capacity_unavailable",
                        error: "run.cloud cannot start another sandbox " +
                            "right now; try again later",
                    },
                    res.status,
                );
            }
            if (res.status < 200 || res.status >= 300) {
                // only input errors carry run.cloud's text: it is about the
                // caller's request; any other refusal gets a generic answer
                return await refuse(
                    res.status,
                    res.status === 400 || res.status === 413 ||
                        res.status === 422
                        ? $.pick(answered, ["$.error", "$.code"]) as {
                            code?: string;
                            error?: string;
                        }
                        : {
                            code: "create_refused",
                            error: "run.cloud refused the sandbox create " +
                                "(HTTP " + res.status + ")",
                        },
                );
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
            const readState = async () => {
                const read = await utils.http({ method: "GET", path })
                    .catch(() => ({ status: 0, body: null }));
                const state = read.status >= 200 && read.status < 300 &&
                        typeof read.body === "object" && read.body !== null &&
                        !Array.isArray(read.body)
                    ? $.optionalGet(read.body, "$.state")
                    : undefined;
                return { read, state };
            };
            const { read, state } = await readState();
            // a read without a state (any non-2xx, a 404, a lost call, a
            // body without `state`) decides nothing: read again
            if (typeof state !== "string") {
                return { kind: "RUNNING", pollAfterMs: 2_000 };
            }
            if (state === "running") {
                return {
                    kind: "COMPLETED",
                    httpStatus: 201,
                    output: read.body,
                };
            }
            if (
                state === "pending" || state === "starting" ||
                state === "building_image"
            ) {
                return { kind: "RUNNING", pollAfterMs: 2_000 };
            }
            if (
                state === "destroying" || state === "destroyed" ||
                state === "failed" || state === "stopped" ||
                state === "interrupted" || state === "archived" ||
                state === "pausing" || state === "paused" ||
                state === "resuming"
            ) {
                // it ended (or a replay found it ended) instead of running:
                // never own it. Destroy it, and settle only when a fresh
                // read shows it ending; otherwise try again next tick (and
                // stop does the same when the run's time is up)
                await utils.http({ method: "DELETE", path }).catch(() => null);
                const after = await readState();
                if (
                    after.state === "destroying" ||
                    after.state === "destroyed" || after.state === "failed"
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 502,
                        output: {
                            code: "sandbox_start_failed",
                            error: "the sandbox did not start (state " +
                                state + ")",
                        },
                    };
                }
            }
            // an unknown state, or an end not yet confirmed: read again
            return { kind: "RUNNING", pollAfterMs: 2_000 };
        },
        stop: async ({ data, utils }) => {
            const $ = utils.json;
            const base = "/run-cloud/sandboxes";
            const known = data.lifecycle.state.externalRunId;
            // Without an id from the start, the run tag finds what this run
            // made. Never a second POST under the idempotency key: that
            // could create the sandbox this stop is cleaning up.
            const found = known !== undefined ? undefined : await utils.http({
                method: "GET",
                path: base,
                queryParams: {
                    tag: "monid.run:" + data.run.runId,
                    limit: "10",
                },
            }).catch(() => ({ status: 0, body: null }));
            const items = found === undefined ||
                    typeof found.body !== "object" || found.body === null ||
                    Array.isArray(found.body)
                ? undefined
                : $.optionalGet(found.body, "$.items");
            if (
                found !== undefined &&
                (found.status < 200 || found.status >= 300 ||
                    !Array.isArray(items))
            ) {
                // the host must alarm on this: a sandbox may be left
                return {
                    kind: "UNRESOLVED",
                    reason: "run.cloud list by run tag answered " +
                        found.status + ": a sandbox of run " +
                        data.run.runId + " may exist",
                };
            }
            const ids = known !== undefined
                ? [known]
                : (Array.isArray(items) ? items : [])
                    .filter((item) =>
                        $.optionalGet(item, "$.state") !== "destroyed"
                    )
                    .map((item) => String($.optionalGet(item, "$.id") ?? ""))
                    .filter((one) => one !== "");
            if (ids.length === 0) return undefined;
            // a destroy counts only when a fresh read shows it ending
            const confirmed = await Promise.all(ids.map(async (id) => {
                const path = base + "/" + encodeURIComponent(id);
                await utils.http({ method: "DELETE", path }).catch(() => null);
                const read = await utils.http({ method: "GET", path })
                    .catch(() => ({ status: 0, body: null }));
                const state = read.status >= 200 && read.status < 300 &&
                        typeof read.body === "object" && read.body !== null &&
                        !Array.isArray(read.body)
                    ? $.optionalGet(read.body, "$.state")
                    : undefined;
                return state === "destroying" || state === "destroyed" ||
                    state === "failed";
            }));
            if (confirmed.every((one) => one)) {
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
                reason: "run.cloud sandbox " +
                    ids.filter((_, n) => !confirmed[n]).join(", ") +
                    " of run " + data.run.runId + " is not confirmed destroyed",
            };
        },
    },
});
