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
            "Deploy, publish, and host a multi-user web app (up to 200 " +
            "files, 10 MB total, with index.html) at a live HTTPS URL " +
            "with Kavela's built-in backend: user sign-in, saved " +
            "database tables, server routes, file storage, and an " +
            "optional in-app AI assistant. Pass 'files' and an " +
            "optional 'slug'. For a plain HTML app, `import { kavela } " +
            'from "@kavela/sdk"` works by name inside `<script ' +
            'type="module">` with no build step: put `kapp.json` at ' +
            'the top level for tables (e.g. `{"name":"Book ' +
            'club","entities":[{"name":"books","fields":{"title":"text"}}]}`), ' +
            "include a sign-in button calling `await " +
            "kavela.auth.signIn()` from a real click before " +
            "`kavela.data.create` / `kavela.data.list`, and add an " +
            "optional assistant in `agents/agent.md` (first line `# " +
            "Name`, rest instructions; never public) called via " +
            "`kavela.chat.send({ thread: kavela.chat.newThread(), " +
            "message, onEvent })` from a real click, reading streamed " +
            'text in `onEvent` (`e.type === "text"`). Server routes ' +
            "also work before a claim when built with Vite using " +
            "`@kavela/sdk/vite` (`public/kapp.json`, root " +
            "`agents/agent.md`, upload `dist`). Returns 'siteId', " +
            "'url', 'version', 'paidUntil', and a 'claimUrl' that can " +
            "be used once (also returned by /get). Costs $4.49 for " +
            "publishing and the first month, then renews at " +
            "$1.20/month until released or claimed, with free updates " +
            "and rollbacks via /update. Docs and SDK reference: " +
            "https://docs.kavela.ai/docs/pages-api and " +
            "https://mcp.kavela.ai/sdk/calls.md",
        notes: [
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
            "Live rooms, waking the assistant from a server route, a " +
            "row's 'tell the maker' email, server secrets, Stripe " +
            "payments, custom domains, badge removal, maker-funded " +
            "visitor AI, search indexing, and traffic past per-page " +
            "limits open after claiming via claimUrl.",
            "If claimFirst is returned (live rooms, WhatsApp, or " +
            "server secrets), those features stay off until claimed; " +
            "tell the user to open claimUrl right away.",
            "Per-page limits until claimed (isolated per app): 1,000 " +
            "page loads, 5,000 requests, and 10,000 rows written per " +
            "day, plus 100 MB saved data; kept out of search engines " +
            "until claimed. Updates are free (up to 50/24h, last 10 " +
            "versions kept).",
            "Claiming via claimUrl moves the app and its saved data " +
            "into the user's Kavela account with no publishing fee, " +
            "stops Monid renewals after the paid month, and ends Monid " +
            "API access for that app. Ended apps and their data are " +
            "deleted 30 days after going offline.",
            "Refused with no charge: apps asking for passwords, card " +
            "numbers, or one-time codes outside Kavela sign-in, and " +
            "pages that redirect by themselves. For a static HTML page " +
            "($0.20/month) use /publish; for a /_submit form page " +
            "($1.20/month) use /publish-form.",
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
                body: { ...data.input.body!, renews: true },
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
                typeof siteId !== "string"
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
                    ...(Array.isArray(at("$.claim_first"))
                        ? {
                            claimFirst: at("$.claim_first"),
                            claimFirstNote: String(at("$.claim_first_note"))
                                .replace("claim_url", "claimUrl"),
                        }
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
                body: { ...data.input.body!, renews: true },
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
                typeof siteId !== "string"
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
                    ...(Array.isArray(at("$.claim_first"))
                        ? {
                            claimFirst: at("$.claim_first"),
                            claimFirstNote: String(at("$.claim_first_note"))
                                .replace("claim_url", "claimUrl"),
                        }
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
