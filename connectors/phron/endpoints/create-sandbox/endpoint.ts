import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zCreateSandboxBody } from "./schema/inputs.ts";

/**
 * /create-sandbox — the resource's PROVISIONS anchor. `requestId` is derived
 * from the run id and never taken from the caller: it is Phron's idempotency
 * key across the one account all workspaces share, so a caller-chosen value
 * could answer with another workspace's Sandbox.
 */
export default defineEndpoint({
    meta: {
        displayName: "Create Sandbox",
        summary: "Start a Linux sandbox that bills by the second.",
        description:
            "Create a Sandbox from a template and wait for it to run. " +
            "Three types: a Standard Sandbox (an isolated environment for " +
            "running code; the base template), a Standard Devbox (a full " +
            "Linux machine with its own kernel, Docker, systemd and a " +
            "desktop; the computer template) and a Performance Devbox (the " +
            "same on faster processors, computer with cpu " +
            "SANDBOX_CPU_PERFORMANCE, Germany only). A Devbox costs more " +
            "while it runs: https://phron.net/pricing/devbox/ . It " +
            "is owned by your workspace and billed while it runs (vCPU, " +
            "memory and disk) and while it is paused (its kept state), " +
            "until you delete it or its lifetime ends.",
        docsUrl: "https://phron.net/docs/sandboxes/types/",
        notes: [
            "Running this SPENDS MONEY until the Sandbox is deleted.",
            "A Sandbox that does not start within two minutes is deleted " +
            "and the call fails. If the delete fails, the call returns the " +
            "Sandbox instead, and it is yours.",
        ],
    },
    endpoint: "/create-sandbox",
    request: {
        method: "POST",
        path: "/zonhoren.phron.v1.SandboxService/CreateSandbox",
    },
    input: {
        schema: {
            body: zCreateSandboxBody.extend({
                name: zCreateSandboxBody.shape.name.unwrap().default(
                    "sandbox",
                ),
                lifetimeSeconds: zCreateSandboxBody.shape.lifetimeSeconds
                    .unwrap().default(3600),
            }),
        },
    },
    timeouts: { requestMs: 60_000, runMs: 120_000, pollMs: 1_000 },
    resources: {
        provisions: [{
            id: "phron/sandbox",
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const id = $.optionalStr(data.output, "$.sandbox.id");
                if (id === undefined) {
                    throw new Error(
                        "phron returned success but no readable sandbox id",
                    );
                }
                const name = $.optionalStr(data.output, "$.sandbox.name");
                const location = $.optionalStr(
                    data.output,
                    "$.sandbox.location",
                );
                const vcpus = $.optionalNum(
                    data.output,
                    "$.sandbox.size.vcpus",
                );
                const memoryGib = $.optionalNum(
                    data.output,
                    "$.sandbox.size.memoryGib",
                );
                return {
                    resource: "phron/sandbox",
                    externalId: id,
                    identifier: name ?? id,
                    data: {
                        ...(name !== undefined ? { name } : {}),
                        ...(location !== undefined ? { location } : {}),
                        ...(vcpus !== undefined ? { vcpus } : {}),
                        ...(memoryGib !== undefined ? { memoryGib } : {}),
                    },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
    lifecycle: {
        start: async ({ data, utils }) => {
            const $ = utils.json;
            const input = data.input.body as Record<string, Json>;
            // a UUID that is the same for every retry of this run
            const hex = [0, 1, 2, 3].map((seed) => {
                let hash = 0x811c9dc5 ^ seed;
                const id = data.run.runId;
                for (let i = 0; i < id.length; i++) {
                    hash = Math.imul(hash ^ id.charCodeAt(i), 0x01000193);
                }
                return (hash >>> 0).toString(16).padStart(8, "0");
            }).join("");
            const requestId = hex.slice(0, 8) + "-" + hex.slice(8, 12) +
                "-8" + hex.slice(13, 16) + "-8" + hex.slice(17, 20) + "-" +
                hex.slice(20);
            const request: Record<string, Json> = {
                requestId,
                templateId: input.templateId,
                name: input.name,
                maxLifetimeSeconds: input.lifetimeSeconds,
            };
            if (input.location !== undefined) {
                request.location = input.location;
            }
            if (input.cpu !== undefined) request.cpu = input.cpu;
            if (input.idleTimeoutSeconds !== undefined) {
                request.idleTimeoutSeconds = input.idleTimeoutSeconds;
            }
            // one of the pair alone is sent too: Phron refuses it, rather
            // than the Sandbox starting at a size the caller did not ask for
            if (input.vcpus !== undefined || input.memoryGib !== undefined) {
                const size: Record<string, Json> = {};
                if (input.vcpus !== undefined) size.vcpus = input.vcpus;
                if (input.memoryGib !== undefined) {
                    size.memoryGib = input.memoryGib;
                }
                request.size = size;
            }
            const created = await utils.http({
                method: "POST",
                path: "/zonhoren.phron.v1.SandboxService/CreateSandbox",
                body: request,
            });
            const id = $.optionalStr(created.body, "$.sandbox.id");
            const state = $.optionalStr(created.body, "$.sandbox.state");
            if (
                created.status < 200 || created.status >= 300 ||
                id === undefined || state !== "SANDBOX_STATE_CREATING"
            ) {
                return {
                    kind: "COMPLETED",
                    httpStatus: created.status,
                    output: created.body,
                };
            }
            return {
                kind: "RUNNING",
                state: { externalRunId: id, data: { created: created.body } },
            };
        },
        // the Sandbox exists from here on: a read that fails is tried again
        poll: async ({ data, utils, logger }) => {
            try {
                const read = await utils.http({
                    method: "POST",
                    path: "/zonhoren.phron.v1.SandboxService/GetSandbox",
                    body: { sandboxId: data.lifecycle.state.externalRunId! },
                });
                if (
                    read.status >= 200 && read.status < 300 &&
                    utils.json.optionalStr(read.body, "$.sandbox.state") !==
                        "SANDBOX_STATE_CREATING"
                ) {
                    return {
                        kind: "COMPLETED",
                        httpStatus: 200,
                        output: read.body,
                    };
                }
            } catch (error) {
                logger.warn("phron sandbox read failed", {
                    error: String(error),
                });
            }
            return { kind: "RUNNING" };
        },
        // out of runMs, or the run was cancelled: the engine drops a
        // cancelled run's answer, so delete the Sandbox (it costs nothing
        // while it starts) rather than leave one nobody has a record of
        stop: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId!;
            for (let attempt = 1; attempt <= 3; attempt++) {
                try {
                    const res = await utils.http({
                        method: "POST",
                        path: "/zonhoren.phron.v1.SandboxService/DeleteSandbox",
                        body: { sandboxId: id },
                    });
                    if (
                        res.status === 404 ||
                        (res.status >= 200 && res.status < 300)
                    ) {
                        return {
                            kind: "COMPLETED",
                            httpStatus: 504,
                            output: {
                                code: "deadline_exceeded",
                                message: "The Sandbox did not start in time " +
                                    "and was deleted.",
                            },
                        };
                    }
                    logger.warn("phron sandbox delete failed", {
                        id,
                        status: res.status,
                    });
                } catch (error) {
                    logger.warn("phron sandbox delete failed", {
                        id,
                        error: String(error),
                    });
                }
                if (attempt < 3) await utils.sleep(1000);
            }
            // still there: answer what create said, so it is recorded
            const kept = data.lifecycle.state.data as { created: Json };
            return { kind: "COMPLETED", httpStatus: 200, output: kept.created };
        },
    },
});
