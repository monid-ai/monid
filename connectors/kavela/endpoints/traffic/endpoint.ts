import { defineEndpoint, type Json, Unit, UsageModelKind } from "@shared/core";
import { zTrafficBody } from "../../schema/common.ts";

/** `POST /traffic`: requests past an owned page's free day. */
export default defineEndpoint({
    meta: {
        displayName: "Buy Page Traffic",
        summary: "Buy 100,000 extra requests for a page or app past daily " +
            "limits; $1.50 per pack.",
        description: "Buy prepaid traffic packs for a hosted page or app by " +
            "passing 'siteId' and 'packs' (1 to 100; $1.50 per pack of " +
            "100,000 requests). Packs never expire and are only " +
            "consumed after the page exceeds its free daily allowance " +
            "of 1,000 page loads or 5,000 requests (every image, " +
            "script, and data call counts as 1; server route calls " +
            "count as 4). Keeps the page online past daily limits " +
            "instead of resting until 00:00 UTC. Check remaining " +
            "requests with /get.",
        notes: [
            "If Kavela does not answer within 60 seconds, Monid keeps " +
            "the run open and retries with the same idempotency key: " +
            "one purchase, one charge.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/traffic",
    request: { method: "POST", path: "/api/v3/pages/traffic" },
    input: { schema: { body: zTrafficBody } },
    timeouts: { requestMs: 60_000, runMs: 330_000, pollMs: 10_000 },
    resources: { uses: [{ id: "kavela/page", key: "$.body.siteId" }] },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "traffic packs",
            description: "packs of 100,000 requests",
            consumes: { credit: "default", amount: 1.5 },
        },
        estimate: ({ data }) => ({ counts: { CREDIT: data.input.body.packs } }),
        evidence: ({ data }) => ({ counts: { CREDIT: data.input.body.packs } }),
        /** What Kavela says it took, so its book and this one agree. */
        consolidate: ({ data, utils }) => {
            const $ = utils.json;
            const charged = $.optionalGet(data.output, "$.chargedUsd");
            const credits: Record<string, number> =
                typeof charged === "number" && charged > 0
                    ? { default: charged }
                    : {};
            return { credits, output: $.omit(data.output, ["chargedUsd"]) };
        },
    },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const key: string = data.run.runId;
            const body = data.input.body!;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/traffic",
                headers: { "Idempotency-Key": key },
                body: { site_id: body.siteId, packs: body.packs },
            }).catch((error) => {
                // Only a call that failed in transit: it may have arrived.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            const at = (path: string) =>
                typeof res?.body === "object" && res.body !== null
                    ? $.optionalGet(res.body, path)
                    : undefined;
            const code = at("$.error.code");
            // A try before this one may have been paid, so only Kavela's own
            // refusal of this key settles it, never one at the door.
            const refused = res !== undefined &&
                [400, 404, 409, 410, 413, 422].includes(res.status) &&
                typeof code === "string" &&
                !["in_progress", "busy", "try_again"].includes(code);
            if (refused) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const done = at("$.site_id");
            if (
                res === undefined || res.status < 200 || res.status >= 300 ||
                typeof done !== "string" || done === ""
            ) {
                logger.warn("kavela call unanswered", {
                    status: res?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    state: { stage: "asked", data: { key } },
                    pollAfterMs: 10_000,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    siteId: done,
                    requestsAdded: at("$.requests_added") ?? null,
                    extraRequestsLeft: at("$.extra_requests_left") ?? null,
                    chargedUsd: at("$.charged_usd") ?? null,
                } as Json,
            };
        },
        poll: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const key = $.optionalGet(data.lifecycle.state.data ?? {}, "$.key");
            if (typeof key !== "string") {
                throw Object.assign(
                    new Error("kavela poll without its key"),
                    { retriable: false },
                );
            }
            const body = data.input.body!;
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/traffic",
                headers: { "Idempotency-Key": key },
                body: { site_id: body.siteId, packs: body.packs },
            }).catch((error) => {
                // Only a call that failed in transit: it may have arrived.
                if (error?.retriable === true) return undefined;
                throw error;
            });
            const at = (path: string) =>
                typeof res?.body === "object" && res.body !== null
                    ? $.optionalGet(res.body, path)
                    : undefined;
            const code = at("$.error.code");
            // A try before this one may have been paid, so only Kavela's own
            // refusal of this key settles it, never one at the door.
            const refused = res !== undefined &&
                [400, 404, 409, 410, 413, 422].includes(res.status) &&
                typeof code === "string" &&
                !["in_progress", "busy", "try_again"].includes(code);
            if (refused) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const done = at("$.site_id");
            if (
                res === undefined || res.status < 200 || res.status >= 300 ||
                typeof done !== "string" || done === ""
            ) {
                logger.warn("kavela call unanswered", {
                    status: res?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    state: { stage: "asked", data: { key } },
                    pollAfterMs: 10_000,
                };
            }
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    siteId: done,
                    requestsAdded: at("$.requests_added") ?? null,
                    extraRequestsLeft: at("$.extra_requests_left") ?? null,
                    chargedUsd: at("$.charged_usd") ?? null,
                } as Json,
            };
        },
        /** Stopped with the call unanswered: Kavela is told to give it up by
         *  its key. What is unspent goes back with its charge. Without that
         *  word the host must reconcile. */
        stop: async ({ data, utils }) => {
            const $ = utils.json;
            const key = $.optionalGet(data.lifecycle.state.data ?? {}, "$.key");
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/release",
                body: { publish_key: typeof key === "string" ? key : null },
            }).catch(() => undefined);
            const status = typeof res?.body === "object" && res.body !== null
                ? $.optionalGet(res.body, "$.status")
                : undefined;
            if (
                res !== undefined && res.status >= 200 && res.status < 300 &&
                status === "given_up"
            ) return;
            return {
                kind: "UNRESOLVED",
                reason: "kavela did not confirm that the call was given up",
            };
        },
    },
});
