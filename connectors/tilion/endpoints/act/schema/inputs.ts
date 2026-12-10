import { z } from "zod";
import { ACT_ACTIONS } from "../../../schema/common.ts";

/**
 * `POST /v1/session/{session_id}/act` body (api/app.py ActRequest on main,
 * 2026-12-07). Which fields an action needs is a cross-field rule the
 * vendor enforces with 400 slugs (click_requires_selector_or_by_text,
 * fill_requires_selector, press_requires_key, wait_for_requires_selector);
 * it is stated in the endpoint notes because a JSON Schema cannot carry it.
 */
export const zActBody = z.object({
    action: z.enum(ACT_ACTIONS).describe(
        "What to do: 'click' (selector or by_text), 'type' (text, into " +
            "selector or the focused element), 'fill' (replace a field's " +
            "value: selector + text), 'press' (key), 'scroll' (dy pixels, " +
            "default 800), 'hover' (selector), 'right_click' (selector), " +
            "'drag' (selector onto target_selector), 'set_range' (a range " +
            "input: selector + text as the value), 'set_clipboard' (text) " +
            "or 'wait_for' (selector appears, about 10 s then 404).",
    ),
    selector: z.string().min(1).max(2048).describe(
        "CSS selector of the target element, ideally one returned by " +
            "Elements so it resolves to exactly one element.",
    ).optional(),
    by_text: z.string().min(1).max(512).describe(
        "For click: the visible text of the clickable element (buttons, " +
            "links, inputs; labels are not clickable targets).",
    ).optional(),
    text: z.string().max(20000).describe(
        "The value for type, fill, set_range and set_clipboard. Never " +
            "logged or echoed back.",
    ).optional(),
    target_selector: z.string().min(1).max(2048).describe(
        "For drag: the CSS selector of the drop target.",
    ).optional(),
    key: z.string().min(1).max(64).describe(
        "For press: the key or chord, e.g. 'Enter', 'Tab', 'Escape', " +
            "'ArrowDown', 'Control+V'.",
    ).optional(),
    dy: z.number().int().min(-200000).max(200000).describe(
        "For scroll: pixels down (negative scrolls up). Default 800.",
    ).optional(),
    secret: z.boolean().describe(
        "For fill: the value is a password, token or one-time code; it is " +
            "typed through the keyboard path and kept out of scripts, logs " +
            "and recordings. A password input takes this path on its own.",
    ).optional(),
}).strict();
