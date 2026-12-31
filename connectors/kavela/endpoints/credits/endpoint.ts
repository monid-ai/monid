import { defineEndpoint, type Json, Unit, UsageModelKind } from "@shared/core";
import { zCreditsBody } from "../../schema/common.ts";

/** `POST /credits`: money for what an owned page itself uses. */
export default defineEndpoint({
    meta: {
        displayName: "Add Page Balance",
        summary: "Add prepaid balance ($1 to $50, max $50 unspent) for AI, " +
            "WhatsApp, and live rooms.",
        description: "Add prepaid balance to a hosted page or app by passing " +
            "'siteId' and 'usd' (whole dollars, 1 to 50 per call, up to " +
            "$50 unspent balance on a page at once; $1 for $1, no " +
            "bonus, never expires). Pages start at $0. Balance pays " +
            "for what the page uses: visitor AI answers (when " +
            "owner-funded; about $0.03 each), WhatsApp assistant " +
            "replies, scheduled AI runs, and live rooms ($0.10 for " +
            "each clock hour in which someone joins, per 10 rooms). A " +
            "default $5/day spending limit protects the balance " +
            "(change free via manage balance.set). Non-refundable as " +
            "cash; unused balance moves to the user's Kavela account " +
            "if claimed, and is lost if released.",
        notes: [
            "If Kavela does not answer within 60 seconds, Monid keeps " +
            "the run open and retries with the same idempotency key: " +
            "one top-up, one charge.",
            "At $0 or at the daily limit, AI, WhatsApp replies, and " +
            "new live rooms stop; the page itself stays online.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/credits",
    request: { method: "POST", path: "/api/v3/pages/credits" },
    input: { schema: { body: zCreditsBody } },
    timeouts: { requestMs: 60_000, runMs: 330_000, pollMs: 10_000 },
    resources: { uses: [{ id: "kavela/page", key: "$.body.siteId" }] },
    usage: {
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "dollars added",
            description: "whole US dollars added to the page balance",
            consumes: { credit: "default", amount: 1 },
        },
        estimate: ({ data }) => ({ counts: { CREDIT: data.input.body.usd } }),
        evidence: ({ data }) => ({ counts: { CREDIT: data.input.body.usd } }),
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
                path: "/api/v3/pages/credits",
                headers: { "Idempotency-Key": key },
                body: { site_id: body.siteId, usd: body.usd },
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
                    addedUsd: at("$.added_usd") ?? null,
                    balanceUsd: at("$.balance_usd") ?? null,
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
                path: "/api/v3/pages/credits",
                headers: { "Idempotency-Key": key },
                body: { site_id: body.siteId, usd: body.usd },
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
                    addedUsd: at("$.added_usd") ?? null,
                    balanceUsd: at("$.balance_usd") ?? null,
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
