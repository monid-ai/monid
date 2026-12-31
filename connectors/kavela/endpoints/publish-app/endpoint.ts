import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zPublishAppBody } from "../../schema/common.ts";

/** `POST /publish-app`: puts a page online as a `kavela/page` this workspace owns.
 *
 *  A PUBLISH LEFT UNANSWERED KEEPS THE RUN OPEN. One lost in transit, or one
 *  that meets this run's earlier attempt (`409 in_progress`), may still put
 *  the page online: settling the run there would leave a page nobody owns,
 *  with rent. So the poll sends the same request again under the same key,
 *  and Kavela gives the first answer: one page, one charge. A run stopped
 *  before that gives the publish up, so nothing it made goes on. */
export default defineEndpoint({
    meta: {
        displayName: "Publish Full App",
        summary: "Deploy a web app with login, tables, routes, and AI; " +
            "$4.49 first month, $1.20/mo.",
        description:
            "Deploy and host a multi-user web app (200 files, 10 MB, " +
            "with index.html) at a live HTTPS URL with sign-in, saved " +
            "tables, server routes, live rooms, WhatsApp, payments, " +
            "and an optional AI assistant. Pass 'files' and optional " +
            "'slug'. In plain HTML <script type=\"module\">, import { " +
            'kavela } from "@kavela/sdk" works with no build: declare ' +
            "tables in kapp.json, call kavela.auth.signIn() on a " +
            "click, and add agents/agent.md (# Name on line 1; read " +
            "replies in onEvent on a click). Build server routes with " +
            "Vite (@kavela/sdk/vite, upload dist). Costs $4.49 first " +
            "month, then $1.20/month; use /manage, /credits, /traffic, " +
            "and /domain for full control.",
        notes: [
            "Large or built bundles can be passed via filesUrl (an " +
            "HTTPS link to a .zip or .tar.gz containing index.html, " +
            "including signed links from Monid file storage) instead of " +
            "inline files, under the same file count and size limits.",
            "Charges $4.49 at publish (includes the first month), then " +
            "renews at $1.20/month (reported via observed usage on the " +
            "kavela/page resource) from your Monid balance until " +
            "released or claimed; if your balance runs out, the app " +
            "stays online until paidUntil and then ends.",
            "If Kavela does not answer within 60 seconds, Monid keeps " +
            "the run open and retries with the same idempotency key " +
            "for up to 5.5 minutes: one app, one charge.",
            "Rows belong to the signed-in visitor, so every app with " +
            "tables needs a sign-in button calling " +
            "kavela.auth.signIn() from a click. Assistant replies " +
            "spend the visitor's own Kavela credits, must start from a " +
            "click (otherwise Kavela prompts first), and stream into " +
            "onEvent rather than the returned promise.",
            "Refused with no charge: apps asking for passwords, card " +
            "numbers, or one-time codes outside Kavela sign-in, and " +
            "pages that redirect by themselves. For a static HTML page " +
            "($0.20/month) use /publish; for a /_submit form page " +
            "($1.20/month) use /publish-form.",
            "Each page includes 1,000 page loads or 5,000 requests a " +
            "day (every image, script, and data call counts as 1; " +
            "server route calls count as 4), plus 10,000 rows written " +
            "a day, 100 MB saved data, and 1 GB files; past daily " +
            "traffic limits the page rests until 00:00 UTC unless you " +
            "buy extra requests with /traffic ($1.50 per 100,000).",
            "Claiming is optional (only search indexing on " +
            "*.kavela.app requires it; connected custom domains are " +
            "indexed and owner emails work via /manage): claimUrl " +
            "moves the page, its data, and unused balance into the " +
            "user's own Kavela account, stops Monid renewals after the " +
            "paid month, and ends Monid access.",
            "If nextSteps is returned, each line names the one call a " +
            "part of the app still needs (balance, server keys, " +
            "WhatsApp).",
        ],
        docsUrl: "https://docs.kavela.ai/docs/pages-api",
        categories: ["web-hosting"],
    },
    endpoint: "/publish-app",
    request: { method: "POST", path: "/api/v3/pages/publish-app" },
    input: { schema: { body: zPublishAppBody } },
    timeouts: { requestMs: 60_000, runMs: 330_000, pollMs: 10_000 },
    resources: {
        provisions: [{
            id: "kavela/page",
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const siteId = $.optionalStr(data.output, "$.siteId");
                const at = $.optionalGet(data.output, "$.url");
                const url = typeof at === "string" ? at : undefined;
                if (siteId === undefined) {
                    throw new Error("kavela published but gave no page id");
                }
                return {
                    resource: "kavela/page",
                    externalId: siteId,
                    identifier: url ?? siteId,
                    data: { url: url ?? "", form: false, app: true },
                    observedUsage: {
                        rent: { credit: "default", amount: 1.2 },
                    },
                };
            },
        }],
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            label: "publishing and the first month",
            consumes: { credit: "default", amount: 4.49 },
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
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/publish-app",
                headers: { "Idempotency-Key": key },
                body: {
                    ...$.omit(data.input.body! as Json, ["filesUrl"]) as object,
                    ...("filesUrl" in data.input.body!
                        ? { files_url: data.input.body.filesUrl }
                        : {}),
                    renews: true,
                } as Json,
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
            // A try before this one may have made the page, so only Kavela's word on
            // this publish settles it. A refusal at the door (a key, a limit,
            // a proxy) says nothing of that try.
            const refused = res !== undefined &&
                (([400, 413, 422].includes(res.status) &&
                    typeof code === "string") ||
                    (res.status === 409 && code === "key_used"));
            if (refused) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const siteId = at("$.site_id");
            if (
                res === undefined || res.status < 200 || res.status >= 300 ||
                typeof siteId !== "string" || siteId === ""
            ) {
                logger.warn("kavela publish unanswered", {
                    status: res?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    state: { stage: "publish", data: { key } },
                    pollAfterMs: 10_000,
                };
            }
            const note = at("$.claim_note");
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    siteId,
                    url: at("$.url") ?? null,
                    version: at("$.version") ?? null,
                    paidUntil: at("$.paid_until") ?? null,
                    claimUrl: at("$.claim_url") ?? null,
                    ...(Array.isArray(at("$.next_steps"))
                        ? { nextSteps: at("$.next_steps") }
                        : {}),
                    claimNote: typeof note === "string"
                        ? note.replace("claim_url", "claimUrl")
                        : null,
                    chargedUsd: at("$.charged_usd") ?? null,
                } as Json,
            };
        },
        poll: async ({ data, utils, logger }) => {
            const $ = utils.json;
            const key = $.optionalGet(data.lifecycle.state.data ?? {}, "$.key");
            if (typeof key !== "string") {
                throw Object.assign(
                    new Error("kavela publish poll without its key"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "POST",
                path: "/api/v3/pages/publish-app",
                headers: { "Idempotency-Key": key },
                body: {
                    ...$.omit(data.input.body! as Json, ["filesUrl"]) as object,
                    ...("filesUrl" in data.input.body!
                        ? { files_url: data.input.body.filesUrl }
                        : {}),
                    renews: true,
                } as Json,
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
            // An earlier try may have made the page, so only Kavela's word on
            // this publish settles it. A refusal at the door (a key, a limit,
            // a proxy) says nothing of that try.
            const refused = res !== undefined &&
                (([400, 413, 422].includes(res.status) &&
                    typeof code === "string") ||
                    (res.status === 409 && code === "key_used"));
            if (refused) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const siteId = at("$.site_id");
            if (
                res === undefined || res.status < 200 || res.status >= 300 ||
                typeof siteId !== "string" || siteId === ""
            ) {
                logger.warn("kavela publish unanswered", {
                    status: res?.status ?? 0,
                });
                return {
                    kind: "RUNNING",
                    state: { stage: "publish", data: { key } },
                    pollAfterMs: 10_000,
                };
            }
            const note = at("$.claim_note");
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: {
                    siteId,
                    url: at("$.url") ?? null,
                    version: at("$.version") ?? null,
                    paidUntil: at("$.paid_until") ?? null,
                    claimUrl: at("$.claim_url") ?? null,
                    ...(Array.isArray(at("$.next_steps"))
                        ? { nextSteps: at("$.next_steps") }
                        : {}),
                    claimNote: typeof note === "string"
                        ? note.replace("claim_url", "claimUrl")
                        : null,
                    chargedUsd: at("$.charged_usd") ?? null,
                } as Json,
            };
        },
        /** Stopped with a publish unanswered: Kavela is told to give it up by
         *  its key. What it made goes and its charge with it. Without that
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
                reason: "kavela did not confirm that the publish was given up",
            };
        },
    },
});
