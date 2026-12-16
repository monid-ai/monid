import { z } from "zod";

/**
 * Request fields every Scrappey request command shares, mirrored from
 * docs.scrappey.com ("request.get" parameter and advanced-option tables,
 * "Browser actions", "Proxies", "Autoparse", 2026-12-15). Optionality only,
 * no `.default()` (design D25). Each endpoint spreads the fragments it
 * exposes into its own strict body, so an unknown key — `session` above all,
 * see provider.ts — is rejected before the wire.
 */

/** Where the page is fetched from and with what state. */
export const target = {
    url: z.string().min(1).describe(
        "The page to fetch, as a full http(s) URL.",
    ),
    pageUrl: z.string().min(1).describe(
        "Load this page first to establish cookies and state, then fetch " +
            "`url` from inside the same browser.",
    ).optional(),
    customHeaders: z.record(z.string(), z.string()).describe(
        "Headers that override the browser's defaults, e.g. " +
            '{"accept-language": "de-DE"}.',
    ).optional(),
    cookies: z.string().describe(
        "Raw cookie string set before the page loads, e.g. 'a=1; b=2'.",
    ).optional(),
    cookiejar: z.array(
        z.object({
            name: z.string().min(1),
            value: z.string(),
            domain: z.string().optional(),
            path: z.string().optional(),
        }),
    ).describe(
        "Cookies set before the page loads, as {name, value, domain, path}.",
    ).optional(),
    localStorage: z.record(z.string(), z.string()).describe(
        "Key-value pairs written to the page's localStorage before it loads.",
    ).optional(),
};

/** Network origin. Every proxy option is included in the price. */
export const proxy = {
    proxyCountry: z.string().min(1).describe(
        "Country of the built-in residential proxy, spelled as one word, " +
            "e.g. 'UnitedStates', 'Germany', 'UnitedKingdom'.",
    ).optional(),
    proxyRegion: z.string().min(1).describe(
        "US state or city of the built-in proxy, used with proxyCountry " +
            "'UnitedStates'.",
    ).optional(),
    proxy: z.string().regex(/^(https?|socks4|socks5):\/\//).describe(
        "Your own proxy instead of the built-in pool: http://, socks4:// or " +
            "socks5://, with user:pass@ when it needs authentication.",
    ).optional(),
    premiumProxy: z.boolean().describe(
        "Use the premium residential pool (already the default; no extra " +
            "cost).",
    ).optional(),
    mobileProxy: z.boolean().describe(
        "Accepted for compatibility; served from the residential pool at no " +
            "extra cost.",
    ).optional(),
    datacenter: z.boolean().describe(
        "Accepted for compatibility; served from the residential pool at no " +
            "extra cost.",
    ).optional(),
};

/** Browser behaviour: scripted steps and challenge handling. */
export const browser = {
    browserActions: z.array(
        z.looseObject({
            type: z.enum([
                "click",
                "type",
                "goto",
                "wait",
                "wait_for_selector",
                "wait_for_function",
                "wait_for_load_state",
                "wait_for_cookie",
                "execute_js",
                "scroll",
                "hover",
                "keyboard",
                "dropdown",
                "switch_iframe",
                "set_viewport",
                "if",
                "while",
                "solve_captcha",
                "remove_iframes",
                "click_and_hold",
            ]).describe("The step to run."),
        }),
    ).describe(
        "Steps run in order after the page loads, e.g. " +
            '[{"type": "click", "cssSelector": "#more"}, ' +
            '{"type": "wait", "wait": 2}] (wait is in seconds). Each step ' +
            "takes its own fields (cssSelector, text, wait, code, url, " +
            "timeout, ...); see " +
            "docs.scrappey.com/docs/browser-actions.",
    ).optional(),
    automaticallySolveCaptchas: z.boolean().describe(
        "Solve captchas found on the page. A solved captcha adds 0.6-2 " +
            "credits to the request.",
    ).optional(),
    captchaMethod: z.enum(["token", "click"]).describe(
        "How captchas are solved when automaticallySolveCaptchas is on. " +
            "Default 'token'.",
    ).optional(),
    datadomeMode: z.boolean().describe(
        "Run in the environment tuned for DataDome, Kasada and FunCaptcha " +
            "verification pages.",
    ).optional(),
    overwriteLocale: z.string().min(2).describe(
        "Force the browser language, e.g. 'en-US', instead of deriving it " +
            "from the proxy country.",
    ).optional(),
    forceUniqueFingerprint: z.boolean().describe(
        "Use a fresh browser configuration for this request.",
    ).optional(),
};

/** What comes back in `solution`. */
export const outputs = {
    markdown: z.boolean().describe(
        "Also return the page as Markdown in solution.markdown.",
    ).optional(),
    includeLinks: z.boolean().describe(
        "Also return every link on the page.",
    ).optional(),
    includeImages: z.boolean().describe(
        "Also return every image URL on the page.",
    ).optional(),
    cssSelector: z.string().min(1).describe(
        "Return only the elements matching this CSS selector. A selector " +
            "that matches nothing fails the request (CODE-0027, not charged).",
    ).optional(),
    screenshot: z.boolean().describe(
        "Also return a full-page JPEG screenshot, base64 in " +
            "solution.screenshot.",
    ).optional(),
    screenshotUpload: z.boolean().describe(
        "Upload the screenshot and return its link in solution.screenshotUrl.",
    ).optional(),
    screenshotWidth: z.number().int().min(1).describe(
        "Screenshot viewport width in pixels. Default 1280.",
    ).optional(),
    screenshotHeight: z.number().int().min(1).describe(
        "Screenshot viewport height in pixels. Default 1024.",
    ).optional(),
    pdf: z.boolean().describe(
        "Also render the page to a PDF, base64 in the response.",
    ).optional(),
    video: z.boolean().describe(
        "Record the browser run and return a link in solution.videoUrl.",
    ).optional(),
    interceptFetchRequest: z.array(z.string().min(1)).describe(
        "Capture the responses of background fetch/XHR calls whose URL " +
            'contains one of these strings, e.g. ["/api/products"].',
    ).optional(),
    regex: z.union([z.string(), z.array(z.string())]).describe(
        "Regular expression (or expressions) to run over the HTML; matches " +
            "are returned.",
    ).optional(),
    filter: z.array(z.string()).describe(
        'Keep only these keys of solution, e.g. ["markdown"], to shrink ' +
            "the response.",
    ).optional(),
};

/** AI extraction — the one input-gated surcharge. */
export const extraction = {
    autoparse: z.boolean().describe(
        "Extract structured JSON from the page with AI. Adds 5 credits " +
            "(1 with model 'deepseek').",
    ).optional(),
    structure: z.record(z.string(), z.unknown()).describe(
        "The JSON shape autoparse should fill, e.g. " +
            '{"title": "str", "price": "float"}.',
    ).optional(),
    model: z.enum(["deepseek"]).describe(
        "Cheaper autoparse model: 'deepseek' adds 1 credit instead of 5.",
    ).optional(),
};
