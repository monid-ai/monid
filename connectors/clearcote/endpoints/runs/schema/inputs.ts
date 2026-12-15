import { z } from "zod";

/**
 * `POST /api/v1/runs` request body, mirrored from clearcotelabs.com/docs/runs
 * and /docs/cloud (2026-12-15). Optionality only, no `.default()` (design
 * D25); the vendor's own defaults are stated in each description.
 *
 * STRICT: an unknown key is rejected before the wire. Left out on purpose
 * (see provider.ts): `profile` (saved cookies, scoped to the shared key),
 * `secrets` and a custom `proxy` (credentials a gateway should not carry),
 * `handoff` (nobody on a gateway can take the browser over), `keepAlive`
 * (refused by runs anyway), `record`, `worker` and `version`.
 */
export const zRunBody = z.strictObject({
    task: z.string().min(1).max(4000).describe(
        "What the agent should do, in plain words (1 to 4000 characters). " +
            "Say what to find or do and, with a `schema`, what to return.",
    ).meta({
        examples: [
            "Find the date of the next bank holiday in England and Wales.",
        ],
    }),
    url: z.string().regex(/^https?:\/\/\S+$/).max(2048).describe(
        "The page the run starts on, as a full http(s) URL. Almost every " +
            "task needs one: the agent works with the controls on the page.",
    ).optional(),
    schema: z.record(z.string(), z.unknown()).describe(
        "A JSON Schema (draft-07) for `result.output`. Its top-level `type` " +
            'must be "object" or "array"; at most 16 KB and 20 levels deep. ' +
            "The run only succeeds when the output matches it.",
    ).optional(),
    maxGb: z.number().min(0.001).max(1).describe(
        "The most browser traffic the run may use, in GB (for example " +
            "0.05). Traffic is the main cost, so this ceiling bounds the " +
            "run's price; the run stops when it is reached.",
    ),
    maxSteps: z.number().int().min(1).max(100).describe(
        "The most steps the agent may take before it stops with `budget` " +
            "(default 40).",
    ).optional(),
    timeoutSec: z.number().int().min(10).max(900).describe(
        "How long the run may take, in seconds (default and maximum 900).",
    ).optional(),
    country: z.string().regex(/^[A-Za-z]{2}$/).describe(
        "Residential proxy country as a 2-letter code, e.g. 'us' or 'gb'.",
    ).optional(),
    state: z.string().min(1).max(8).describe(
        "Proxy region code within `country`, e.g. 'ca' or 'ny'.",
    ).optional(),
    city: z.string().min(1).max(40).describe(
        "Proxy city within `state`, e.g. 'los angeles'.",
    ).optional(),
    platform: z.enum(["windows", "linux", "macos", "android"]).describe(
        "The operating system the browser presents (default windows).",
    ).optional(),
    brand: z.enum(["Chrome", "Edge", "Opera", "Vivaldi"]).describe(
        "The browser brand it presents (default Chrome).",
    ).optional(),
    locale: z.string().regex(/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*(,.+)?$/)
        .describe("Browser language, e.g. 'en-US' or 'de-DE,de'.")
        .optional(),
    timezone: z.string().regex(/^[A-Za-z_]+(\/[A-Za-z0-9_+-]+)*$/).describe(
        "IANA time zone, e.g. 'Europe/Amsterdam'. By default it follows " +
            "the proxy's location.",
    ).optional(),
    adblock: z.boolean().describe("Block ads and trackers.").optional(),
    humanize: z.boolean().describe(
        "Move the mouse and type like a person.",
    ).optional(),
    solveCheckboxes: z.boolean().describe(
        "Click through checkbox challenges automatically.",
    ).optional(),
    solveSliders: z.boolean().describe(
        "Solve slider challenges automatically.",
    ).optional(),
    solvePressHold: z.boolean().describe(
        "Solve press-and-hold challenges automatically.",
    ).optional(),
});
