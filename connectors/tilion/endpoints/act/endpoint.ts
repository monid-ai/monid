import { defineEndpoint, UsageModelKind } from "@shared/core";
import { zActBody } from "./schema/inputs.ts";
import { zSessionPathParams } from "../../schema/common.ts";

/**
 * Act - `POST /v1/session/{session_id}/act`: one human-style input on the
 * driven tab. Eleven actions (the docs list seven; hover, right_click, drag
 * and set_range are accepted too and passed 3/3 on prod 2026-12-07).
 * Free per call. A vendor refusal (400 missing argument, 404 element not
 * found) is data with zero usage; a 200 with `ok: false` is also data.
 */
export default defineEndpoint({
    meta: {
        displayName: "Act",
        summary:
            "One human-style input on the current page: click, type, fill, press, scroll, hover, right-click, drag, set a range, set the clipboard, or wait for an element.",
        description: "Perform one human-style input on the session's current " +
            "page: click an element (by CSS selector or by its visible " +
            "text), type into a field or the focused element, fill a field " +
            "(replace its value; secret true for passwords and codes), " +
            "press a key or chord, scroll by pixels, hover, right-click, " +
            "drag one element onto another, set a range slider's value, " +
            "put text on the session's clipboard, or wait for a selector to " +
            "appear. Call Elements first to get a selector that resolves to " +
            "one element. Returns ok, the action, and error.",
        docsUrl: "https://docs.tilion.dev/sessions/driving",
        categories: ["browser-automation"],
        notes: [
            "Required arguments by action: click needs selector or by_text; " +
            "fill, hover, right_click, set_range and wait_for need selector; " +
            "drag needs selector and target_selector; press needs key; " +
            "type, fill, set_range and set_clipboard take text. A missing " +
            "argument answers 400 with a slug naming it.",
            "A selector that matches nothing answers 404 element_not_found; " +
            "by_text that matches no clickable element answers 404 " +
            "no_clickable_element_matching_text. Both are data: zero usage.",
            "The first action after a navigate can take much longer (about " +
            "20 s was measured) while the page is observed; later actions " +
            "on the same page are sub-second.",
            "409 no_page_loaded: navigate first. 409 session_busy and 409 " +
            "session_driven_by_client as on every drive route.",
        ],
    },
    request: { method: "POST", path: "/session/{session_id}/act" },
    input: { schema: { pathParams: zSessionPathParams, body: zActBody } },
    // the first action after a navigate was measured at 21.8 s (page
    // observation); 60 s keeps that inside the budget
    timeouts: { requestMs: 60_000, runMs: 65_000 },
    resources: {
        uses: [{
            id: "tilion/browser-session",
            key: "$.pathParams.session_id",
        }],
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
