import { defineProvider, presets } from "@shared/core";

/**
 * ClearCote (clearcotelabs.com) — hosted anti-detect browsers and a browser
 * agent on top of them. The one endpoint here is the agent run
 * (`clearcote#runs`): a task in plain words in, JSON out. The hosted CDP
 * browsers (`/api/v1/browsers`) are not exposed: they hand back a WebSocket
 * for Playwright or Puppeteer, which an HTTP caller cannot drive.
 *
 * AUTH: `Authorization: Bearer cc_live_…` (docs /docs/cloud).
 *
 * BILLING: one prepaid balance in euros. A run pays for its browser per GB
 * of traffic (EUR 1/GB, managed residential proxy included) and for its
 * agent per million tokens; the rates are snapshotted onto each run and the
 * final run carries the total in `costEur.total`, which is the vendor's
 * own claim (design D27). The pool is MICRO-euros (EUR 0.000001), so a
 * run of a few hundredths of a cent stays a whole number and every fold is
 * exact; the euro conversion is the broker card's job.
 *
 * NOT EXPOSED, because every caller of a gateway shares one ClearCote key:
 *   - `profile`: named profiles keep cookies and storage between runs, scoped
 *     to the key, so a caller-chosen name could load another caller's
 *     signed-in state;
 *   - `secrets` and a custom `proxy`: passwords, TOTP seeds and proxy
 *     credentials would travel through, and possibly be logged by, the
 *     gateway;
 *   - `handoff`: it pauses the run for a person to take the browser over
 *     through a link, which no gateway caller can act on;
 *   - `record`, `worker`, `version`, `keepAlive`: account and fleet controls.
 *
 * Errors are JSON `{error, code?}` (`retryAfterSec` with NO_CAPACITY).
 */
export default defineProvider({
    name: "clearcote",
    meta: {
        displayName: "ClearCote",
        summary: "A browser agent in a hosted anti-detect browser: task " +
            "in, JSON out.",
        description: "ClearCote runs browser tasks for agents. Describe " +
            "what to do on a website in plain words and a browser agent " +
            "does it in a hosted Clearcote browser: an anti-detect " +
            "Chromium with its fingerprint spoofed in the engine itself " +
            "and a residential proxy in the country you choose. It " +
            "returns the data you asked for, checked against your JSON " +
            "Schema, plus the final page as Markdown and every step it " +
            "took. You pay for what the run used: browser traffic per GB " +
            "and the agent's model tokens.",
        homepageUrl: "https://www.clearcotelabs.com",
        docsUrl: "https://www.clearcotelabs.com/docs/runs",
        categories: ["web-scraping"],
        notes: [
            "A run that ended is billed whenever ClearCote billed it, " +
            "including a `failed` run whose agent stopped early " +
            "(`result.status` blocked, needs_input or budget) or whose " +
            "output did not match the schema: check `status` and " +
            "`result.status`. Only a run that cost nothing (expired in " +
            "the queue, a browser that never started) is an error.",
            "`maxGb` is required: traffic is the main cost, and it is the " +
            "ceiling the run's price is held against.",
            "Each run starts in a fresh browser with no saved cookies; " +
            "sign-ins, saved profiles and secrets are not available " +
            "through this gateway.",
        ],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://www.clearcotelabs.com/api/v1" },
    lifecycle: {
        start: async ({ data, utils, logger }) => {
            logger.info("creating clearcote run", { url: data.request.url });
            const res = await utils.request();
            if (res.status < 200 || res.status >= 300) {
                // 400 invalid options, 401 bad key, 402 balance, 403
                // suspended, 429 rate or concurrency limit, 503 no capacity:
                // DATA, zero-billed by the engine.
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const id = utils.json.optionalGet(res.body, "$.id");
            if (typeof id !== "string" || id === "") {
                throw new Error("ClearCote did not return a run id");
            }
            return { kind: "RUNNING", state: { externalRunId: id } };
        },
        poll: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) {
                throw Object.assign(
                    new Error("clearcote poll without externalRunId in state"),
                    { retriable: false },
                );
            }
            const res = await utils.http({
                method: "GET",
                url: data.request.url + "/" + encodeURIComponent(id),
            });
            if (
                res.status === 429 ||
                (res.status >= 500 && res.status <= 599)
            ) {
                // The LOOKUP failed, not the run, which keeps going (and
                // keeps costing): stay RUNNING and back off. Bounded by runMs.
                logger.warn("clearcote run lookup transient", {
                    id,
                    status: res.status,
                });
                return { kind: "RUNNING", pollAfterMs: 15_000 };
            }
            if (res.status < 200 || res.status >= 300) {
                return {
                    kind: "COMPLETED",
                    httpStatus: res.status,
                    output: res.body,
                };
            }
            const get = (path: string) =>
                utils.json.optionalGet(res.body, path);
            const status = get("$.status");
            if (
                status === undefined || status === "queued" ||
                status === "running" || status === "waiting_for_human"
            ) {
                return { kind: "RUNNING" };
            }
            const r = get("$.result");
            const result = r !== null && typeof r === "object"
                ? {
                    status: get("$.result.status") ?? null,
                    detail: get("$.result.detail") ?? null,
                    url: get("$.result.url") ?? null,
                    title: get("$.result.title") ?? null,
                    output: get("$.result.output") ?? null,
                    outputError: get("$.result.outputError") ?? null,
                    markdown: get("$.result.markdown") ?? null,
                    steps: get("$.result.steps") ?? [],
                    elapsedMs: get("$.result.elapsedMs") ?? null,
                }
                : null;
            const run = {
                id,
                status,
                task: get("$.task") ?? null,
                url: get("$.url") ?? null,
                createdAt: get("$.createdAt") ?? null,
                startedAt: get("$.startedAt") ?? null,
                endedAt: get("$.endedAt") ?? null,
                endReason: get("$.session.endReason") ?? null,
                result,
                costEur: get("$.costEur") ?? null,
            };
            const total = utils.json.optionalNum(res.body, "$.costEur.total") ??
                0;
            if (status === "succeeded" || total > 0) {
                return { kind: "COMPLETED", httpStatus: 200, output: run };
            }
            // Ended and never billed: an error the engine zero-bills, with
            // our status and their 200 kept (design D12).
            const detail = get("$.result.detail");
            return {
                kind: "COMPLETED",
                httpStatus: status === "expired" ? 504 : 502,
                providerHttpStatus: 200,
                output: {
                    error: status === "expired"
                        ? "No ClearCote browser picked the run up in time " +
                            "(5 minutes). It was not billed; try again."
                        : typeof detail === "string" && detail !== ""
                        ? detail
                        : "The run ended as " + String(status) +
                            (run.endReason ? " (" + run.endReason + ")" : "") +
                            " without being billed.",
                    code: String(status).toUpperCase(),
                    run,
                },
            };
        },
        stop: async ({ data, utils, logger }) => {
            const id = data.lifecycle.state.externalRunId;
            if (id === undefined) return;
            const res = await utils.http({
                method: "DELETE",
                url: data.request.url + "/" + encodeURIComponent(id),
            });
            if (res.status < 200 || res.status >= 300) {
                // best effort: a run that already ended has nothing to stop
                logger.warn("clearcote run cancel failed (ignored)", {
                    id,
                    status: res.status,
                });
            }
        },
    },
    usage: {
        credits: { default: { label: "ClearCote micro-euros" } },
        /** The vendor's OWN claim: the ended run's `costEur.total`, in
         *  micro-euros. Entry
         *  omitted when absent (an error body), so nothing is claimed. */
        consolidate: ({ data, utils }) => {
            const total = utils.json.optionalNum(
                data.output,
                "$.costEur.total",
            );
            return {
                credits: {
                    ...(total !== undefined
                        ? { default: Math.round(total * 1_000_000) }
                        : {}),
                },
            };
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const body = data.output;
            if (typeof body === "string") {
                return {
                    message: body !== "" ? body : "ClearCote API error",
                    raw: body,
                };
            }
            const isObject = typeof body === "object" && body !== null &&
                !Array.isArray(body);
            const error = isObject
                ? utils.json.optionalGet(body, "$.error")
                : undefined;
            const code = isObject
                ? utils.json.optionalGet(body, "$.code")
                : undefined;
            const retry = isObject
                ? utils.json.optionalGet(body, "$.retryAfterSec")
                : undefined;
            return {
                message: typeof error === "string" && error !== ""
                    ? error
                    : "ClearCote API error",
                ...(typeof code === "string" ? { code } : {}),
                ...(typeof retry === "number" ? { retryAfterSec: retry } : {}),
                raw: body,
            };
        },
    },
});
