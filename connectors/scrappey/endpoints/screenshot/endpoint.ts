import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { zScreenshotBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1` `request.get` with `screenshot` and `screenshotUpload` —
 * a full-page JPEG of any URL, returned as a link. `filter` keeps the base64
 * copy in the vendor's answer only as a fallback: `fromResponse` returns it
 * just when the upload link is missing.
 *
 * BILLING: always a browser request (1 credit; no screenshot surcharge),
 * plus the captcha surcharge in tenths of a credit.
 */
export default defineEndpoint({
    meta: {
        displayName: "Scrappey Screenshot",
        summary: "Take a full-page screenshot of any URL in a real browser " +
            "and get a link to the image.",
        description: "Render a web page in a real browser on a residential " +
            "proxy and capture the whole page as a JPEG, returned as a " +
            "link. Set the viewport size, the proxy country, cookies or " +
            "headers, and run browser actions first (log-in steps, close " +
            "a banner, scroll to load images). Useful for visual checks, " +
            "archiving, and giving a vision model what a visitor sees. " +
            "Failed requests are not charged.",
        docsUrl: "https://docs.scrappey.com/docs/screenshot",
        categories: ["web-scraping"],
        notes: [
            "`screenshot` (base64 JPEG) is returned only when Scrappey " +
            "could not upload the image; otherwise `screenshotUrl` is set.",
        ],
    },
    endpoint: "/screenshot",
    request: { method: "POST", path: "/v1" },
    input: {
        schema: { body: zScreenshotBody },
        toRequest: ({ data }) => ({
            ...data.input,
            body: {
                ...(typeof data.input.body === "object" &&
                        data.input.body !== null &&
                        !Array.isArray(data.input.body)
                    ? data.input.body
                    : {}),
                cmd: "request.get",
                screenshot: true,
                screenshotUpload: true,
                filter: [
                    "screenshotUrl",
                    "screenshot",
                    "currentUrl",
                    "statusCode",
                ],
            },
        }),
    },
    usage: {
        model: {
            kind: UsageModelKind.COMPOSITE,
            components: {
                browser_request: {
                    kind: UsageModelKind.PER_CALL,
                    label: "browser request",
                    description: "a successful request rendered in a real " +
                        "browser",
                    consumes: { credit: "default", amount: 1 },
                },
                additional_cost: {
                    kind: UsageModelKind.PER_UNIT,
                    unit: Unit.CREDIT,
                    label: "surcharge (tenths of a credit)",
                    description: "solution.additionalCost × 10 — " +
                        "automatically solved captchas (+0.6 to +2)",
                    consumes: { credit: "default", amount: 0.1 },
                },
            },
        },
        estimate: () => ({ counts: { additional_cost: 0 } }),
        evidence: ({ data, utils }) => {
            const extra = utils.json.optionalNum(
                data.output,
                "$.solution.additionalCost",
            ) ?? 0;
            return { counts: { additional_cost: Math.round(extra * 10) } };
        },
    },
    output: {
        fromResponse: ({ data, utils }) => {
            const url = utils.json.optionalGet(
                data.output,
                "$.solution.currentUrl",
            );
            const status = utils.json.optionalGet(
                data.output,
                "$.solution.statusCode",
            );
            const link = utils.json.optionalGet(
                data.output,
                "$.solution.screenshotUrl",
            );
            const image = utils.json.optionalGet(
                data.output,
                "$.solution.screenshot",
            );
            const hasLink = typeof link === "string" && link !== "";
            return {
                url: typeof url === "string" ? url : null,
                // browser requests carry no statusCode (live, 2026-12-15);
                // direct HTTP requests do
                ...(typeof status === "number" ? { statusCode: status } : {}),
                screenshotUrl: hasLink ? link : null,
                ...(!hasLink && typeof image === "string"
                    ? { screenshot: image }
                    : {}),
            };
        },
    },
});
