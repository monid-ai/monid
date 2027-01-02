import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
export default defineEndpoint({
    meta: {
        displayName: "Render Blender",
        summary:
            "Turn a .blend or Blender Python script into an MP4 within an approved budget.",
        description:
            "Choose one source. Use a temporary direct HTTPS download for packed .blend files up to 512 MiB, raw base64 for small files up to 1 MiB, or a self-contained Blender 5.2 Python script up to 64 KiB. Only send files or scripts you have permission to share. Use inclusive frame numbers. Authorize max_credits before starting. A successful Python draft costs one credit even if the movie exceeds the remaining budget. Download the returned movie promptly.",
        categories: ["video-generation"],
        docsUrl: "https://frameflock.com/docs/render",
    },
    endpoint: "/render_blender",
    request: { method: "POST", path: "/monid/render" },
    input: {
        schema: {
            body: z.strictObject({
                source: z.discriminatedUnion("type", [
                    z.strictObject({
                        type: z.literal("url"),
                        url: z.string().max(8192).regex(
                            /^https:\/\/[^\s/@]+\/[^\s]*$/,
                        ),
                    }),
                    z.strictObject({
                        type: z.literal("file"),
                        base64: z.string().min(4).max(1398104),
                    }),
                    z.strictObject({
                        type: z.literal("python"),
                        script: z.string().min(1).max(65536),
                    }),
                ]),
                speed: z.enum(["standard", "fast"]),
                max_credits: z.number().int().min(25).max(100000000),
                frame_range: z.strictObject({
                    first: z.number().int().min(0).max(1048574),
                    last: z.number().int().min(0).max(1048574),
                }).optional(),
            }),
        },
    },
    resources: {
        uses: [{
            id: "frameflock/workspace",
            ensure: async ({ data, utils }) => {
                const resource = "frameflock/workspace";
                const externalId = encodeURIComponent(data.scope.key);
                const rows = await utils.resources.owned({ resource });
                if (!rows.length) return [{ resource, externalId, data: {} }];
                if (rows.length !== 1 || rows[0].externalId !== externalId) {
                    throw new Error("Workspace mismatch");
                }
                return [];
            },
        }],
    },
    lifecycle: {
        start: async ({ data, utils }) => {
            const rows = await utils.resources.owned({
                resource: "frameflock/workspace",
            });
            if (rows.length !== 1) throw new Error("Missing workspace binding");
            const workspace = rows[0].externalId;
            const r = await utils.request({
                headers: {
                    "Idempotency-Key": data.run.runId,
                    "X-Frameflock-Workspace": workspace,
                },
            }).catch((e) => {
                if (e?.retriable === true) return undefined;
                throw e;
            });
            if (!r || r.status === 408 || r.status === 429 || r.status >= 500) {
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId: data.run.runId,
                        stage: "retry_submit",
                    },
                    pollAfterMs: 15000,
                };
            }
            if (r.status !== 200) {
                return {
                    kind: "COMPLETED",
                    httpStatus: r.status,
                    output: r.body,
                };
            }
            if (
                utils.json.optionalGet(r.body, "$.charged_credits") !==
                    undefined
            ) {
                return { kind: "COMPLETED", httpStatus: 200, output: r.body };
            }
            return {
                kind: "RUNNING",
                state: { externalRunId: data.run.runId },
            };
        },
        poll: async ({ data, utils }) => {
            // The host may call each lifecycle phase with a fresh run handle.
            const externalRunId = data.lifecycle.state.externalRunId;
            if (!externalRunId) throw new Error("Missing original render ID");
            const rows = await utils.resources.owned({
                resource: "frameflock/workspace",
            });
            if (rows.length !== 1) throw new Error("Missing workspace binding");
            const workspace = rows[0].externalId;
            const headers = {
                "Idempotency-Key": externalRunId,
                "X-Frameflock-Workspace": workspace,
            };
            const retry = data.lifecycle.state.stage === "retry_submit";
            const r = await (retry
                ? utils.request({ headers })
                : utils.http({ method: "GET", path: "/monid/render", headers }))
                .catch(
                    (e) => {
                        if (e?.retriable === true) {
                            return undefined;
                        }
                        throw e;
                    },
                );
            if (!r || r.status >= 500 || r.status === 408 || r.status === 429) {
                return { kind: "RUNNING", pollAfterMs: 30000 };
            }
            if (r.status !== 200) {
                throw new Error(
                    "Check the original run for settlement.",
                );
            }
            if (
                utils.json.optionalGet(r.body, "$.state") === "awaiting_input"
            ) {
                return {
                    kind: "RUNNING",
                    state: {
                        externalRunId,
                        stage: "retry_submit",
                    },
                };
            }
            if (
                utils.json.optionalGet(r.body, "$.charged_credits") !==
                    undefined
            ) {
                return { kind: "COMPLETED", httpStatus: 200, output: r.body };
            }
            return {
                kind: "RUNNING",
                state: { externalRunId, stage: "poll" },
            };
        },
        stop: async ({ data, utils }) => {
            const externalRunId = data.lifecycle.state.externalRunId;
            // Omitting state on UNRESOLVED retains the last known order for reconciliation.
            const rows = await utils.resources.owned({
                resource: "frameflock/workspace",
            }).catch(() => []);
            if (!externalRunId || rows.length !== 1) {
                return {
                    kind: "UNRESOLVED",
                    reason: "Missing render ID or workspace binding.",
                };
            }
            const r = await utils.http({
                method: "POST",
                path: "/monid/render/stop",
                headers: {
                    "Idempotency-Key": externalRunId,
                    "X-Frameflock-Workspace": rows[0].externalId,
                },
            }).catch(() =>
                undefined
            );
            if (
                !r || r.status !== 200 ||
                utils.json.optionalGet(r.body, "$.charged_credits") ===
                    undefined
            ) {
                return {
                    kind: "UNRESOLVED",
                    reason: "Cancellation pending. Reconcile the original run.",
                };
            }
            return { kind: "COMPLETED", httpStatus: 200, output: r.body };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({
            counts: { CREDIT: data.input.body.max_credits },
        }),
        evidence: ({ data, utils }) => {
            const n = utils.json.optionalNum(data.output, "$.charged_credits");
            const draft = utils.json.optionalNum(
                data.output,
                "$.draft_credits",
            );
            const state = utils.json.optionalGet(data.output, "$.state");
            if (
                n === undefined || !Number.isSafeInteger(n) || n < 0 ||
                n > data.input.body.max_credits ||
                (draft !== 0 && draft !== 1) || draft > n ||
                (draft === 1 && data.input.body.source.type !== "python") ||
                ![
                    "complete",
                    "cancelled",
                    "failed",
                    "unavailable",
                    "over_budget",
                    "too_long",
                    "refused",
                ].includes(String(state)) ||
                (state !== "complete" && state !== "cancelled" && n !== draft)
            ) {
                throw new Error("Invalid settlement");
            }
            return { counts: { CREDIT: n } };
        },
    },
});
