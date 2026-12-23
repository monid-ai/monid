import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zRotateIpBody, zRotateIpPathParams } from "./schema/inputs.ts";

/**
 * Change Exit / Rotate IP - `POST /v1/session/{session_id}/rotate-ip`:
 * move the session to a fresh exit without changing the browser, cookies
 * or tabs. FREE on Tilion's standard pricing (owner decision 2026-12-07).
 * A datacenter rotation moves to another pool address; a residential or
 * ISP session gets a fresh exit of its own kind.
 *
 * NOTE: main ignores a request body, so this endpoint takes NO tier,
 * country or geo input - a rotation keeps the session's current tier. To
 * change tier, open a new session with the tier you want.
 */
export default defineEndpoint({
    meta: {
        displayName: "Change Exit / Rotate IP",
        summary:
            "Move the session to a fresh exit IP, keeping the browser, cookies and tabs.",
        description: "Rotate a browser session to a fresh exit IP without " +
            "touching the browser, its cookies or its tabs: call it when a " +
            "site starts refusing, or between logical tasks. Returns " +
            "rotated, the region the new exit sits in, and fresh_allocation " +
            "(true when a brand-new address was allocated, false when it " +
            "moved to another pool address). A residential or ISP session " +
            "gets a fresh exit of the same kind; a CDP client stays " +
            "connected across the rotation. Expect about 5 to 6 seconds. " +
            "This endpoint keeps the session's exit TIER: to change tier, " +
            "open a new session.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "The exit tier is NOT selectable here on the current data " +
            "plane: a body is ignored and the rotation keeps the current " +
            "tier.",
            "409 exit_ladder_exhausted (no exit to rotate to), 409 " +
            "ip_rotation_unavailable / residential_rotation_unavailable " +
            "(the session is not on a rotatable path), 503 rotation_timeout " +
            "(kept open, retry) are all data.",
            "A bring-your-own-proxy session answers 409 " +
            "customer_proxy_session: change the exit at your proxy provider.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/rotate-ip" },
    input: { schema: { pathParams: zRotateIpPathParams, body: zRotateIpBody } },
    timeouts: { requestMs: 30_000, runMs: 35_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
