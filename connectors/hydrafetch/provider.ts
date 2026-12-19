import {
    defineProvider,
    type HookLogger,
    type LifecycleOutcome,
    type LifecycleStartData,
    type LifecycleTickData,
    type LifecycleUtils,
    presets,
} from "@shared/core";

/**
 * Hydrafetch (hydrafetch.com): web data for agents: any URL as clean
 * Markdown, web and news search, site maps, screenshots, brand identity and
 * design tokens, and open jobs read from company career sites. Every
 * endpoint here is ONE synchronous call against
 * `https://api.hydrafetch.com/v1/web`, auth `X-API-Key: <key>`, envelope
 * `{ data }`; errors are non-2xx `{ error: { code, message } }` and cost 0.
 *
 *   - Credits: ONE pool per workspace. A page read is 1 credit whatever it
 *     took to deliver, a screenshot or a brand 5, a styleguide 10, a search
 *     or a news search 1, a map 1, jobs 1 per 10 returned. A failed, blocked or empty
 *     result costs 0.
 *   - `usage.consolidate`: page reads stamp their own draw in
 *     `data.usage.creditsUsed`; the claim is plucked and the whole `usage`
 *     block (it carries the workspace balance) is stripped. Routes without
 *     a receipt settle on the rate card.
 *   - `lifecycle`: Hydrafetch answers inline for up to 90 s, then answers
 *     202 `{ jobId, status: "running" }` and keeps working; the job still
 *     charges when it finishes. A 2xx other than 202 settles at once. A
 *     202 polls `GET /v1/web/jobs/{id}`: `completed` carries exactly the
 *     body the call would have answered, so it settles through the same
 *     evidence and receipt; `failed` carries `{ code, message, status }`
 *     and settles as error-as-data at that status, never billed. A 429 or
 *     5xx on a status read keeps polling; results are kept for an hour.
 */

const startCall = async (
    { utils }: {
        data: LifecycleStartData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const res = await utils.request();
    if (res.status !== 202) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const jobId = utils.json.optionalStr(res.body, "$.jobId");
    if (jobId === undefined || jobId === "") {
        throw Object.assign(
            new Error("hydrafetch answered 202 without a job id"),
            { retriable: false },
        );
    }
    return {
        kind: "RUNNING",
        state: { externalRunId: jobId },
        pollAfterMs: 3_000,
    };
};

const pollCall = async (
    { data, utils, logger }: {
        data: LifecycleTickData;
        utils: LifecycleUtils;
        logger: HookLogger;
    },
): Promise<LifecycleOutcome> => {
    const jobId = data.lifecycle.state.externalRunId;
    if (jobId === undefined) {
        throw Object.assign(
            new Error("hydrafetch poll without externalRunId in state"),
            { retriable: false },
        );
    }
    const res = await utils.http({
        method: "GET",
        path: "/v1/web/jobs/" + encodeURIComponent(jobId),
    }).catch((error) => {
        if (error?.retriable === true) return undefined;
        throw error;
    });
    if (res === undefined || res.status === 429 || res.status >= 500) {
        logger.warn("hydrafetch job status read failed, polling again", {
            jobId,
            status: res?.status ?? 0,
        });
        return { kind: "RUNNING", pollAfterMs: 5_000 };
    }
    if (res.status < 200 || res.status >= 300) {
        return { kind: "COMPLETED", httpStatus: res.status, output: res.body };
    }
    const status = utils.json.optionalStr(res.body, "$.status");
    if (status === "completed") {
        return {
            kind: "COMPLETED",
            httpStatus: 200,
            output: utils.json.get(res.body, "$.result"),
        };
    }
    if (status === "failed") {
        const failedWith = utils.json.optionalNum(res.body, "$.error.status");
        return {
            kind: "COMPLETED",
            httpStatus: failedWith !== undefined && failedWith >= 400
                ? failedWith
                : 502,
            providerHttpStatus: 200,
            output: {
                success: false,
                error: {
                    code: utils.json.optionalStr(res.body, "$.error.code") ??
                        "JOB_FAILED",
                    message: utils.json.optionalStr(
                        res.body,
                        "$.error.message",
                    ) ?? "The job failed",
                },
            },
        };
    }
    if (status !== "running") {
        logger.warn("hydrafetch job status not recognised, polling again", {
            jobId,
            status: status ?? "",
        });
    }
    return { kind: "RUNNING", pollAfterMs: 3_000 };
};
export default defineProvider({
    name: "hydrafetch",
    meta: {
        displayName: "Hydrafetch",
        summary: "Web data for agents: pages as clean Markdown, search, " +
            "news, site maps, screenshots, brands and jobs.",
        description: "Clean web data for agents. Read any URL as " +
            "LLM-ready Markdown with page metadata and a quality signal, " +
            "search the web or the news, list a site's URLs, capture a " +
            "screenshot, resolve a company's brand (logos, colours, fonts, " +
            "socials) or its full design system, and search open jobs read " +
            "from company career sites. JavaScript rendering and pages that " +
            "block plain fetches are handled server-side at no extra cost. " +
            "A failed, blocked or empty result is never charged.",
        homepageUrl: "https://hydrafetch.com",
        docsUrl: "https://hydrafetch.com/docs",
        categories: ["web-scraping", "web-search", "web-extraction"],
        notes: [
            "Failed, blocked and empty results cost 0: errors are non-2xx " +
            "and a search, map or job search that finds nothing is free.",
            "Page reads are served from a recent capture when one exists; " +
            "send maxAge: 0 to force a live read at the same price.",
        ],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://api.hydrafetch.com/v1/web" },
    // the vendor gives up on a job 300 s after it is queued and charges
    // one that finishes in time; the run outlasts that so it never drops a
    // billed result
    timeouts: { requestMs: 120_000, runMs: 310_000 },
    lifecycle: { start: startCall, poll: pollCall },
    usage: {
        credits: {
            default: {
                label: "Hydrafetch credits",
                description: "the workspace's credit balance; each endpoint " +
                    "states its draw",
            },
        },
        consolidate: ({ data, utils }) => {
            const { value, rest } = utils.json.pluck(
                data.output,
                "$.data.usage",
            );
            const used = utils.json.optionalGet(
                value ?? null,
                "$.creditsUsed",
            );
            return {
                credits: {
                    ...(typeof used === "number" ? { default: used } : {}),
                },
                output: rest,
            };
        },
    },
    output: {
        fromError: ({ data, utils }) => {
            const message = utils.json.optionalGet(
                data.output,
                "$.error.message",
            );
            const code = utils.json.optionalGet(data.output, "$.error.code");
            return {
                message: typeof message === "string" && message !== ""
                    ? message
                    : "Hydrafetch API error",
                ...(typeof code === "string" ? { error_code: code } : {}),
                raw: data.output,
            };
        },
    },
});
