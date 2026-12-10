import { defineEndpoint, type Json, UsageModelKind } from "@shared/core";
import { zPressAndHoldBody } from "./schema/inputs.ts";

/**
 * Press and Hold / Gated Flow - `POST /v1/agent` with task
 * `solve_press_and_hold`: clear a press-and-hold challenge with a
 * human-style pointer hold. The native path is /v1/agent (shared by every
 * agent task), so the identity is DECLARED: `/agent/solve-press-and-hold`.
 *
 * FREE: actions and CAPTCHA solves are unlimited on Tilion's standard
 * pricing (owner decision 2026-12-07).
 *
 * input.toRequest maps the friendly fields onto the agent wire body
 * {session_id, task, params:{url?, hold_ms?, attempts?}} - a closed term
 * (no imports, no captures).
 */
export default defineEndpoint({
    meta: {
        displayName: "Press and Hold",
        summary:
            "Clear a press-and-hold challenge with a human-style pointer hold.",
        description: "Clear a 'press and hold' challenge on the session's " +
            "current page (or at a url) with a human-style pointer hold. " +
            "Returns ok, and data with detected (whether a challenge was " +
            "found), cleared and the page title. Optionally set how long " +
            "the hold lasts (hold_ms, default 3200) and how many attempts " +
            "(default 3). Free: solves are unlimited.",
        docsUrl: "https://docs.tilion.dev/automation/agent-tasks",
        categories: ["browser-automation"],
        notes: [
            "Runs as the agent task solve_press_and_hold; a task that fails " +
            "inside the browser answers 200 with ok false. Free either way: " +
            "only the session's browser minutes and egress bill.",
            "detected false in the data means there was no press-and-hold " +
            "challenge on the page.",
        ],
    },
    endpoint: "/agent/solve-press-and-hold",
    request: { method: "POST", path: "/agent" },
    input: {
        schema: { body: zPressAndHoldBody },
        /** Assemble the agent wire body: task is fixed, the knobs go under
         *  params. Closed term - reads data.input only. */
        toRequest: ({ data }) => {
            const body = (data.input.body ?? {}) as Record<string, Json>;
            const params: Record<string, Json> = {};
            for (const key of ["url", "hold_ms", "attempts"]) {
                if (body[key] !== undefined) params[key] = body[key];
            }
            return {
                ...data.input,
                body: {
                    session_id: body.session_id,
                    task: "solve_press_and_hold",
                    params,
                },
            };
        },
    },
    timeouts: { requestMs: 90_000, runMs: 100_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.body.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
