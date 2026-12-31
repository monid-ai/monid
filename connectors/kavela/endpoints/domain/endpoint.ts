import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zDomainBody } from "../../schema/common.ts";

/** `POST /domain`: the user's own domain on an owned page, rented by the month. */
export default defineEndpoint({
    meta: {
        displayName: "Connect Custom Domain",
        summary: "Connect a custom domain to a hosted page or app; $5/month " +
            "after DNS is added.",
        description:
            "Attach a custom domain to a hosted Kavela page or app by " +
            "passing 'siteId' and 'hostname'. The first call returns " +
            "the DNS records to add and charges nothing. After the " +
            "owner adds those DNS records, call /domain again with the " +
            "same 'siteId' and 'hostname' to verify, connect, and " +
            "start billing at $5/month from your Monid balance until " +
            "released with /domain-release.",
        notes: [
            "The first call answers 409 add_records with the records " +
            "to add, at no charge.",
            "Returns a 'domainId' once connected; keep it for " +
            "/domain-release.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/domain",
    request: { method: "POST", path: "/api/v3/pages/domain" },
    input: { schema: { body: zDomainBody } },
    timeouts: { requestMs: 60_000, runMs: 330_000, pollMs: 10_000 },
    resources: {
        uses: [{ id: "kavela/page", key: "$.body.siteId" }],
        provisions: [{
            id: "kavela/domain",
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const domainId = $.optionalStr(data.output, "$.domainId");
                if (domainId === undefined) {
                    throw new Error("kavela connected but gave no domain id");
                }
                const hostname = $.optionalStr(data.output, "$.hostname") ??
                    domainId;
                return {
                    resource: "kavela/domain",
                    externalId: domainId,
                    identifier: hostname,
                    data: {
                        hostname,
                        siteId: $.optionalStr(data.output, "$.siteId") ?? "",
                    },
                };
            },
        }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "first month",
            consumes: { credit: "default", amount: 5 },
        },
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
                path: "/api/v3/pages/domain",
                headers: { "Idempotency-Key": key },
                body: { site_id: body.siteId, hostname: body.hostname },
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
            const done = at("$.domain_id");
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
                    domainId: done,
                    siteId: body.siteId,
                    hostname: at("$.hostname") ?? null,
                    status: at("$.status") ?? null,
                    records: at("$.records") ?? [],
                    paidUntil: at("$.paid_until") ?? null,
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
                path: "/api/v3/pages/domain",
                headers: { "Idempotency-Key": key },
                body: { site_id: body.siteId, hostname: body.hostname },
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
            const done = at("$.domain_id");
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
                    domainId: done,
                    siteId: body.siteId,
                    hostname: at("$.hostname") ?? null,
                    status: at("$.status") ?? null,
                    records: at("$.records") ?? [],
                    paidUntil: at("$.paid_until") ?? null,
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
