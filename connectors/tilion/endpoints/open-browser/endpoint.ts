import { defineEndpoint, UsageModelKind } from "@shared/core";
import type { Json } from "@shared/core";
import { zOpenBrowserBody } from "./schema/inputs.ts";

/**
 * Open Browser - `POST /v1/session`, the resource lifecycle's CREATES
 * anchor: a 201 provisions `tilion/browser-session` (the seed below) and
 * browser time starts billing by the started minute through the resource
 * rate card. The call itself is free.
 *
 * RESIDENTIAL BY DEFAULT (owner decision 2026-12-08): a session opened
 * through Monid runs on a premium residential exit unless the caller asks
 * otherwise (input.toRequest adds `residential: true` when the input has
 * none; `proxy_type` can still pick isp, which bills the same).
 * `residential: false` asks for a datacenter exit, whose egress bills at
 * the datacenter rate. Monid's Tilion account MUST have premium egress on
 * its plan, or every residential create answers 402.
 *
 * Measured on prod 2026-12-07 (team key, us): 201 in 353 ms (p50 of the
 * benchmark's 10 runs 0.4 to 5.4 s; a residential create with a site
 * check can take the whole 45 s budget), which is why the request budget
 * is 90 s here.
 */
export default defineEndpoint({
    meta: {
        displayName: "Open Browser",
        summary:
            "Open a stealth cloud Chrome session; returns its id plus CDP and Playwright URLs.",
        description: "Open a real, stealth-hardened Chrome in Tilion's cloud " +
            "and get it back ready: a session_id for every session endpoint, " +
            "a raw CDP connect_url and a native playwright_url (1800 s " +
            "token), the persona (device identity) it runs as, its exit and " +
            "exit_tier, and its expiry. Send an empty body for the " +
            "defaults (nearest region, 1 h ttl, 5 min idle " +
            "timeout, residential exit). The session keeps cookies, " +
            "storage and logins between calls; drive it with the session " +
            "endpoints or attach Playwright to the URLs. Billed per started " +
            "minute while open: close it with Close Browser when you are " +
            "done.",
        docsUrl: "https://docs.tilion.dev/sessions/sessions",
        categories: ["browser-automation"],
        notes: [
            "Running this STARTS A METER: the session bills by the started " +
            "minute until it is closed, idles out (idle_timeout, default " +
            "300 s) or reaches its ttl (default 3600 s).",
            "The connect_url and playwright_url tokens last 1800 s; mint " +
            "fresh ones with Get CDP Endpoint. Attaching a client blocks " +
            "REST drives on the session (409 session_driven_by_client) " +
            "until it disconnects.",
            "A session runs on a premium residential exit by default (or " +
            "ISP with proxy_type); its egress bills 2500 Tilion " +
            "credits ($5.00) per GB through the browser-session resource, " +
            "on top of browser time. Pass residential false for a " +
            "datacenter exit at 50 credits ($0.10) per GB.",
        ],
    },
    request: { method: "POST", path: "/session" },
    input: {
        schema: { body: zOpenBrowserBody },
        /** Residential by default: add the switch to the wire body unless
         *  the caller set it (false asks for a datacenter exit). Closed
         *  term - reads data.input only. */
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                residential: true,
                ...((data.input.body ?? {}) as Record<string, Json>),
            },
        }),
    },
    // a site-checked residential create may use its whole 45 s budget and
    // the browser launch on top; 90 s keeps a slow create from timing out
    // after the browser (and its meter) already started
    timeouts: { requestMs: 90_000, runMs: 120_000 },
    resources: {
        provisions: [{
            id: "tilion/browser-session",
            /**
             * PURE, post-success, on the RAW 201 body. The manageability
             * minimum is session_id ALONE: a 201 without it is never
             * "nothing provisioned" (a browser is running and billing),
             * so the THROW maps to PROVISION_CONSTRUCT (host alarms).
             * exit_tier comes from the response when present, else from
             * what the caller asked for: a proxy_type names the tier,
             * residential false is datacenter, otherwise residential.
             */
            seed: ({ data, utils }) => {
                const $ = utils.json;
                const out = data.output;
                const str = (value: unknown): string | undefined =>
                    typeof value === "string" && value !== ""
                        ? value
                        : undefined;
                const num = (value: unknown): number | undefined =>
                    typeof value === "number" && Number.isFinite(value)
                        ? value
                        : undefined;
                const id = str($.optionalGet(out, "$.session_id"));
                if (id === undefined) {
                    throw new Error(
                        "Tilion returned success but no readable session_id",
                    );
                }
                const asked = data.input.body ?? null;
                const proxyType = str($.optionalGet(asked, "$.proxy_type"));
                const tier = str($.optionalGet(out, "$.exit_tier")) ??
                    proxyType ??
                    ($.optionalGet(asked, "$.residential") === false
                        ? "datacenter"
                        : "residential");
                const region = str($.optionalGet(out, "$.region")) ??
                    str($.optionalGet(asked, "$.region"));
                const persona = str($.optionalGet(out, "$.persona"));
                const expiresAt = num($.optionalGet(out, "$.expires_at"));
                return {
                    resource: "tilion/browser-session",
                    externalId: id,
                    identifier: id,
                    data: {
                        session_id: id,
                        // the 201 always carries created_at; 0 is a
                        // self-correcting fallback (the meter and refresh
                        // re-read it from the status route)
                        created_at: num($.optionalGet(out, "$.created_at")) ??
                            0,
                        ...(region !== undefined ? { region } : {}),
                        ...(tier === "datacenter" || tier === "isp" ||
                                tier === "residential" || tier === "mobile"
                            ? { exit_tier: tier }
                            : {}),
                        ...(persona !== undefined ? { persona } : {}),
                        ...(expiresAt !== undefined
                            ? { expires_at: expiresAt }
                            : {}),
                    },
                };
            },
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
