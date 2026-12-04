import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zFetchBody } from "../../schema/fetch.ts";
import { zInteractAction } from "./schema/inputs.ts";

/**
 * `POST /v1/fetch` with `actions` — open a URL in a real browser, run up
 * to 50 steps on it, and get the page back as it stood after the last
 * one. String's own `web_access_interact` MCP tool, ported
 * (docs.usestring.ai/mcp/tools, read 2026-12-04): the same four fields,
 * and every step type except `screenshot`, which that tool leaves out too.
 *
 * `endpoint: "/interact"` is declared because `string#fetch` binds the
 * same native path; the id is `string#interact`.
 *
 * BILLING, from String's own published docs (fetch/browser-actions
 * "Billing" and get-started/pricing, read 2026-12-04): one flat charge
 * per request, however long its steps run, at the browser-based rate the
 * RESPONSE header `x-billed-request-type` names. Steps always run in a
 * browser, so only the two browser lines can fire; which of the two
 * (standard or premium proxy) is picked per destination and is only known
 * once the response names it. Quoted at the Growth-tier rate. String
 * bills the request once `url` loads, even when a later step fails: that
 * comes back as a 200 carrying `error` and `failedActionIndex`, and
 * settles at its line here like any other 200.
 *
 * `solveCaptcha` is not on the input: String rejects `false` with
 * `actions`, so this endpoint leaves the field to String's default.
 *
 * ESTIMATE: the standard line, an honest floor for an output-determined
 * quantity, as on `string#fetch`.
 *
 * SETTLE: the single-tick lifecycle and the evidence fn are byte-identical
 * to `string#fetch`'s (see its doc comment for why the header needs a
 * lifecycle), so the three endpoints share one fnTable entry for each.
 */
export default defineEndpoint({
    meta: {
        displayName: "String Web Access Interact",
        summary: "Open a URL in a real browser, click, type and scroll " +
            "through it, and get the page back as clean Markdown.",
        description: "Open a URL in a real browser, run up to 50 steps on " +
            "it in order (click, type, press a key, hover, scroll, pick an " +
            "option, go to another URL, or wait for an element, a network " +
            "response or a quiet network), and get the page back as it " +
            "stood after the last step: clean, LLM-ready Markdown by " +
            'default, or its HTML with `format: "json"`. For content that ' +
            "only appears once something happens to the page: a consent " +
            "gate clicked through, a search form submitted, a load-more " +
            "button, rows that render as they scroll into view. A " +
            "`waitForResponse` step with `asResult` returns the JSON the " +
            "page fetched from its own API instead of the page. Steps can " +
            "submit forms and change data on the destination, so treat " +
            "every call as one that can. Try `string#fetch` first: it " +
            "renders pages that need JavaScript without any steps, and is " +
            "faster and cheaper.",
        docsUrl: "https://docs.usestring.ai/fetch/browser-actions",
        categories: ["web-scraping", "web-extraction"],
        notes: [
            "A step that fails still comes back as a 200 and is billed: " +
            "`error` and `failedActionIndex` (0-based, into `actions`) " +
            "name it, and `data` is the page as it stood then. `error` " +
            "without `failedActionIndex` means `url` itself did not load.",
            "The whole sequence must finish within 180 seconds, and each " +
            "wait within 30. A `wait` needs `milliseconds` or `selector`, " +
            "and `selector` when it has `frame`; waiting on a `selector` " +
            "moves on as soon as it appears.",
            "`write` and `press` act on whatever has focus, so click the " +
            "field first.",
            "Only one `waitForResponse` step may set `asResult`, and that " +
            'call needs `format: "json"`. `data` is then the matched ' +
            "response's body as a string, described by " +
            "`matchedResponse`, but only when the whole sequence " +
            "succeeded; otherwise `data` is the page.",
        ],
    },
    endpoint: "/interact",
    request: { method: "POST", path: "/fetch" },
    // String gives the steps 180 seconds once `url` has loaded.
    timeouts: { requestMs: 200_000, runMs: 210_000 },
    input: {
        schema: {
            body: zFetchBody.pick({ url: true, countryCode: true }).extend({
                actions: z.array(zInteractAction).min(1).max(50).describe(
                    "The steps to run, 1 to 50, in order, once `url` has " +
                        "loaded.",
                ),
                format: zFetchBody.shape.format.unwrap()
                    .extract(["markdown", "json"])
                    .describe(
                        "'markdown' (the default) for the final page as " +
                            "Markdown in `data`, or 'json' for its HTML.",
                    ).default("markdown"),
            }),
        },
    },
    lifecycle: {
        start: async ({ utils }) => {
            const res = await utils.request();
            const billedType = res.headers["x-billed-request-type"];
            return {
                kind: "COMPLETED",
                httpStatus: res.status,
                output: res.body,
                state: { data: { billedRequestType: billedType ?? null } },
            };
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                browser_standard: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "browser-based, standard proxy",
                    description: "a browser session on a standard proxy",
                    consumes: { credit: "default", amount: 0.0008 },
                },
                browser_premium: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.RESULT,
                    label: "browser-based, premium proxy",
                    description: "a browser session on a premium " +
                        "(residential) proxy",
                    consumes: { credit: "default", amount: 0.00325 },
                },
            },
        },
        estimate: () => ({ counts: { browser_standard: 1 } }),
        evidence: ({ data, utils }) => {
            const model = data.usage.model;
            const lines = model.kind === "COMPOSITE"
                ? Object.keys(model.components)
                : [];
            const billedType = utils.json.optionalGet(
                data.lifecycle?.state ?? null,
                "$.data.billedRequestType",
            );
            if (typeof billedType === "string" && lines.includes(billedType)) {
                return { counts: { [billedType]: 1 } };
            }
            return { counts: {} };
        },
    },
});
