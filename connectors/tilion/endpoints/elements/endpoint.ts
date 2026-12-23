import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zElementsBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Elements - `POST /v1/session/{session_id}/elements`: the actionable
 * elements of the driven tab, each with a selector that resolves back to
 * that one element. The discovery step before Act. Input VALUES are never
 * returned, only their length (value_len). Free.
 */
export default defineEndpoint({
    meta: {
        displayName: "Elements",
        summary:
            "List the actionable elements on the current page, each with a selector that resolves to it.",
        description: "List what an agent can act on in the session's current " +
            "tab: every interactive element (or those matching a CSS " +
            "selector or an accessible-name text filter) with a selector " +
            "that resolves back to exactly that element, its tag, and when " +
            "present its accessible name, href, input type, input_name and " +
            "value_len (the length of an input's value; values themselves " +
            "are never returned). count is the rows returned, matched how " +
            "many passed the filters, truncated whether matched exceeds " +
            "count. This is the discovery step before Act: take the " +
            "selector from here instead of guessing one. Send {} for the " +
            "defaults.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "A selector that matches nothing answers 200 with count 0; a " +
            "selector the browser cannot parse answers 404 element_not_found.",
            "409 'session has no open tab': navigate first.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/elements" },
    input: { schema: { pathParams: zSessionPathParams, body: zElementsBody } },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
