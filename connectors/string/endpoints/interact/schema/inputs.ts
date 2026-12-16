import { z } from "zod";
import { zFetchBody } from "../../../schema/fetch.ts";

/**
 * `actions` on `POST /v1/fetch`, as `string#interact` takes them: every
 * step type String's own `web_access_interact` MCP tool accepts
 * (docs.usestring.ai/mcp/tools, read 2026-12-04), which is every browser
 * action `/v1/fetch` runs except `screenshot`
 * (docs.usestring.ai/fetch/browser-actions and fetch/xhr-capture, read
 * 2026-12-04). Each step is strict, because String rejects any other
 * field with a 400.
 *
 * Cross-field rules String documents cannot survive compilation: a `wait`
 * needs `milliseconds` or `selector`, and `selector` when it has `frame`;
 * only one `waitForResponse` may set `asResult`, and that request needs
 * `format: "json"`. They are the endpoint's `notes`, and String's own 400
 * enforces them.
 */

const zSelector = z.string().min(1).describe(
    "CSS selector of the element.",
);

const zFrame = z.union([
    z.string().min(1),
    z.array(z.string().min(1)).min(1).max(5),
]).describe(
    "Run the step inside an iframe: a selector for the <iframe> element, " +
        "or for an iframe inside another, a list of selectors from the " +
        "outermost iframe in, at most 5.",
);

const zWaitMs = (what: string) =>
    z.number().int().min(0).max(30_000).describe(
        `${what}, 0 to 30000 milliseconds.`,
    );

export const zInteractAction = z.discriminatedUnion("type", [
    z.object({
        type: z.literal("navigate").describe("Open another URL."),
        url: zFetchBody.shape.url,
    }).strict(),
    z.object({
        type: z.literal("click").describe("Click an element."),
        selector: zSelector,
        all: z.boolean().describe("true clicks every match.").optional(),
        frame: zFrame.optional(),
    }).strict(),
    z.object({
        type: z.literal("write").describe(
            "Type text into the element that has focus; click the field " +
                "first.",
        ),
        text: z.string().describe("The text to type."),
    }).strict(),
    z.object({
        type: z.literal("press").describe(
            "Press a key in the element that has focus.",
        ),
        key: z.string().min(1).describe("The key, such as 'Enter' or 'Tab'."),
    }).strict(),
    z.object({
        type: z.literal("hover").describe("Hover over an element."),
        selector: zSelector,
        frame: zFrame.optional(),
    }).strict(),
    z.object({
        type: z.literal("scroll").describe("Scroll the page or an element."),
        direction: z.enum(["up", "down", "left", "right"]).describe(
            "Which way to scroll.",
        ).optional(),
        amount: z.number().describe("How far to scroll, in pixels.")
            .optional(),
        selector: z.string().min(1).describe(
            "CSS selector of the element to scroll, instead of the page.",
        ).optional(),
        frame: zFrame.optional(),
    }).strict(),
    z.object({
        type: z.literal("selectOption").describe(
            "Select one or more options in a <select>.",
        ),
        selector: zSelector,
        value: z.union([z.string(), z.array(z.string()).min(1)]).describe(
            "The option value, or a list of values for a multiple select.",
        ),
        frame: zFrame.optional(),
    }).strict(),
    z.object({
        type: z.literal("wait").describe(
            "Wait for a duration, or for an element to appear.",
        ),
        milliseconds: zWaitMs("How long to wait").optional(),
        selector: z.string().min(1).describe(
            "CSS selector to wait for. Moves on as soon as it appears, so " +
                "prefer it to a fixed duration.",
        ).optional(),
        timeout: zWaitMs(
            "How long to wait for `selector` before the step fails " +
                "(default 30000)",
        ).optional(),
        frame: zFrame.optional(),
    }).strict(),
    z.object({
        type: z.literal("waitForResponse").describe(
            "Wait for an XHR or fetch() response the page receives.",
        ),
        url: z.string().min(1).describe(
            "Matched against each response's URL, as `match` says.",
        ),
        match: z.enum(["contains", "glob", "regex"]).describe(
            "'contains' (the default) for a case-sensitive substring, " +
                "'glob' for a pattern over the whole URL, or 'regex' for an " +
                "RE2 expression.",
        ).optional(),
        methods: z.array(zFetchBody.shape.method.unwrap()).min(1).describe(
            "Only responses to these methods, in any case.",
        ).optional(),
        statusCodes: z.array(z.number().int().min(100).max(599)).min(1)
            .max(20).describe(
                "Only responses with one of these statuses, 1 to 20 " +
                    "codes from 100 to 599.",
            ).optional(),
        timeout: zWaitMs(
            "How long to wait for a match (default 30000)",
        ).optional(),
        onTimeout: z.enum(["fail", "continue"]).describe(
            "'fail' (the default) stops the sequence at this step when " +
                "nothing matched in time; 'continue' moves on.",
        ).optional(),
        asResult: z.boolean().describe(
            "true returns the matched response's body as `data` instead " +
                'of the page. Needs `format: "json"`.',
        ).optional(),
    }).strict(),
    z.object({
        type: z.literal("waitForNetworkIdle").describe(
            "Wait for the page's network to go quiet.",
        ),
        idleTime: z.number().int().min(0).max(10_000).describe(
            "How long the network must stay quiet, 0 to 10000 milliseconds " +
                "(default 500).",
        ).optional(),
        concurrency: z.number().int().min(0).max(10).describe(
            "How many requests may stay in flight while it counts as " +
                "quiet, 0 to 10 (default 0). 1 or 2 suits a page that " +
                "holds a long-poll or analytics request open.",
        ).optional(),
        timeout: z.number().int().min(1).max(30_000).describe(
            "How long to wait, 1 to 30000 milliseconds (default 30000).",
        ).optional(),
        onTimeout: z.enum(["continue", "fail"]).describe(
            "'continue' (the default) moves on when the network is still " +
                "busy at `timeout`; 'fail' stops the sequence.",
        ).optional(),
    }).strict(),
]);
