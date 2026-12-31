import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zWhatsappBody } from "../../schema/common.ts";

/** `POST /whatsapp`: the app's AI agent answers the shop's customers on the
 *  shop's own WhatsApp, rented by the month. */
export default defineEndpoint({
    meta: {
        displayName: "Enable WhatsApp AI Agent",
        summary: "Open a Kavela AI agent to answer customers on the shop's " +
            "own WhatsApp; $15/month.",
        description:
            "Turn on an AI agent to answer real customers on a shop's " +
            "own WhatsApp. Replies in the shop's words, shows prices, " +
            "books times, takes orders, sends exact PayNow requests, " +
            "checks payment pictures, sends reminders, and hands over " +
            "to the owner. Pass 'siteId' (from /publish-app) and " +
            "optional 'answers' ('customers', default, or 'everyone'). " +
            "$15 first month, then $15/month (includes $1 AI balance " +
            "each month; a booking chat is about $0.03).",
        notes: [
            "Connecting the shop's own WhatsApp (via /manage " +
            "whatsapp.link), the simulator, and testing on up to 5 " +
            "named test phones are free. Calling /whatsapp before the " +
            "owner connects returns 409 connect_first with the link to " +
            "send them and charges nothing.",
            "Charges $15 for the first month, then $15/month from your " +
            "Monid balance until released via /whatsapp-release (each " +
            "month adds $1 of AI balance; top up more with /credits). " +
            "Releasing or claiming the app also stops renewal after the " +
            "paid month.",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/whatsapp",
    request: { method: "POST", path: "/api/v3/pages/whatsapp" },
    input: { schema: { body: zWhatsappBody } },
    timeouts: { requestMs: 60_000, runMs: 330_000, pollMs: 10_000 },
    resources: {
        uses: [{ id: "kavela/page", key: "$.body.siteId" }],
        provisions: [{
            id: "kavela/whatsapp",
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const whatsappId = $.optionalStr(
                    data.output,
                    "$.whatsappId",
                );
                if (whatsappId === undefined) {
                    throw new Error("kavela opened WhatsApp but gave no id");
                }
                const siteId = $.optionalStr(data.output, "$.siteId") ?? "";
                return {
                    resource: "kavela/whatsapp",
                    externalId: whatsappId,
                    identifier: siteId,
                    data: { siteId },
                };
            },
        }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "first month",
            consumes: { credit: "default", amount: 15 },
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
                path: "/api/v3/pages/whatsapp",
                headers: { "Idempotency-Key": key },
                body: {
                    site_id: body.siteId,
                    answers: body.answers ?? "customers",
                },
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
            const done = at("$.whatsapp_id");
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
                    whatsappId: done,
                    siteId: body.siteId,
                    answers: at("$.answers") ?? null,
                    aiBalanceUsd: at("$.ai_balance_usd") ?? null,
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
                path: "/api/v3/pages/whatsapp",
                headers: { "Idempotency-Key": key },
                body: {
                    site_id: body.siteId,
                    answers: body.answers ?? "customers",
                },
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
            const done = at("$.whatsapp_id");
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
                    whatsappId: done,
                    siteId: body.siteId,
                    answers: at("$.answers") ?? null,
                    aiBalanceUsd: at("$.ai_balance_usd") ?? null,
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
