import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Floo (getfloo.com) — build and run production web apps with your agent:
 * hosting, Postgres, auth, scheduled jobs and storage, managed through
 * Floo's MCP server and the REST API this connector calls. JSON-over-HTTP
 * against `https://api.getfloo.com/v1` with
 * `Authorization: Bearer <Floo API key>` (the same key the MCP server at
 * `https://api.getfloo.com/mcp` accepts as a bearer token for headless
 * agents; keys are created under API keys at app.getfloo.com/settings).
 *
 * The endpoints below are the deploy loop Floo documents publicly
 * (https://getfloo.com/blog/what-an-agent-can-do-on-floo-end-to-end and
 * https://getfloo.com/docs/guides/mcp, read 2026-12-08):
 *   `POST /apps/{app_id}/deploys`                    -> start a deploy
 *   `GET  /apps/{app_id}/deploys/{deploy_id}`        -> wait on its status
 *   `GET  /apps/{app_id}/logs`                       -> runtime logs
 * The same operations are the MCP tools `create_deploy`, `get_deploy`
 * and `get_logs`. Floo's full surface (plan_deploy / POST /deploy/plan,
 * create_app, set_env_var / POST /apps/{app_id}/env, rollback_deploy /
 * POST /apps/{app_id}/rollback, cron runs) is in Floo's OpenAPI spec at
 * https://api.getfloo.com/openapi.json and can be added endpoint by
 * endpoint in follow-up PRs.
 *
 * BILLING: Floo charges the app owner's Floo account for the platform
 * usage an app consumes (hosting, Postgres, storage); it publishes no
 * per-API-call price for these control-plane calls, so inventing a
 * per-call rate would be fiction. The Monid-facing model is therefore
 * FREE, the tinyfish posture: the calls themselves bill nothing here,
 * and any Floo platform spend stays on the caller's own Floo account.
 *
 * Output and error envelopes are NOT modeled yet: Floo's documented
 * error shape for these three calls was not available from the public
 * docs at authoring time, so responses pass through untouched (the
 * channel3 posture for unmodeled envelopes) rather than guessing at a
 * `fromError` hook. Fixtures likewise need recording against a live
 * Floo key (`deno task record`) before replay tests can be added.
 */
export default defineProvider({
    name: "floo",
    meta: {
        displayName: "Floo",
        summary: "Deploy and operate production web apps your agent " +
            "builds: hosting, Postgres, auth, scheduled jobs and storage.",
        description: "Floo runs agents' web apps in production — deploy " +
            "an app, wait on the deploy, and read its runtime logs " +
            "through the same REST API Floo's hosted MCP server and CLI " +
            "use. Apps get managed Postgres, sign-in for people and " +
            "agents, scheduled jobs, file storage, secrets and env vars, " +
            "and logs, all on the app owner's Floo account. Start with " +
            "create-deploy once an app exists (an agent creates one " +
            "through Floo's plan_deploy / create_app flow), poll " +
            "get-deploy until the deploy is live or failed, and use " +
            "get-logs when something breaks.",
        homepageUrl: "https://getfloo.com",
        docsUrl: "https://getfloo.com/docs/guides/mcp",
        categories: ["app-deployment"],
    },
    auth: { inject: presets.auth.bearer() },
    request: { baseUrl: "https://api.getfloo.com/v1" },
    /** A deploy-status read can wait server-side (Floo documents up to
     *  25 s per get_deploy call), and a deploy submit covers a build
     *  kickoff, so the budget sits well above the 30 s house default
     *  rather than cutting off a wait the vendor intends to serve. */
    timeouts: { requestMs: 60_000, runMs: 75_000 },
    usage: {
        model: { kind: UsageModelKind.FREE },
    },
});
