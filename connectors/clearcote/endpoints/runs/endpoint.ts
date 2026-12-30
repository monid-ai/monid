import { defineEndpoint, Unit, UsageModelKind } from "@shared/core";
import { z } from "zod";
import { zRunBody } from "./schema/inputs.ts";

/**
 * `POST /api/v1/runs` — an agent run: a task in plain words, a page to start
 * on and an optional JSON Schema; Clearcote Jet works through it in a hosted
 * Clearcote browser and returns JSON.
 *
 * JOB PROTOCOL (start, poll and stop live in provider.ts): the create answers 201
 * `{id: "bs_…", status: "queued"}`; `GET /runs/<id>` reports `queued`,
 * `running` or `waiting_for_human` until the run ends as `succeeded`,
 * `failed`, `cancelled` or `expired`; `DELETE /runs/<id>` cancels it.
 *
 * WHAT IS BILLED: exactly what ClearCote billed. A run pays for its browser
 * (traffic) and its agent (tokens) whatever the agent concluded, and the
 * final run reports the total in `costEur.total`. So:
 *   - `succeeded`, or any ended run that cost something (a `failed` run whose
 *     agent stopped with `blocked`, `needs_input`, `budget` or a schema
 *     mismatch) → 200 with the run; the caller reads `status` and
 *     `result.status`. Its steps and page are what was paid for.
 *   - an ended run that cost nothing (`expired` in the queue, never billed;
 *     a browser that never started; a refused balance) → a synthesized
 *     error, `providerHttpStatus` 200, zero usage.
 *
 * OUTPUT: the run without its `session` (the worker, traffic and recording
 * bookkeeping) and without the agent's token counts; `costEur` stays as the
 * receipt the provider `consolidate` reads.
 */
export default defineEndpoint({
    meta: {
        displayName: "ClearCote Agent Run",
        summary: "Give a browser agent a task and a page; get JSON back.",
        description: "Describe a task in plain words, give the page to " +
            "start on and, optionally, a JSON Schema for the data you want. " +
            "A browser agent (Clearcote Jet) does it step by step in a " +
            "hosted anti-detect Chrome with a residential proxy: it clicks, " +
            "types, selects, scrolls and reads, then returns the data " +
            "checked against your schema, the final page as Markdown, and " +
            "every step it took. Use it for tasks that need a real " +
            "browser: searching a site, filling a form, going through " +
            "several pages to find a value. Set `maxGb`, the traffic " +
            "ceiling that bounds the price. Runs take seconds to minutes " +
            "and are polled until they end.",
        docsUrl: "https://www.clearcotelabs.com/docs/runs",
        categories: ["web-scraping"],
    },
    request: { method: "POST", path: "/runs" },
    input: {
        schema: {
            // OUR tightening (D25): the estimate prices the hold from
            // `maxGb`, so it is required and capped at 1 GB, and `runMs`
            // below only covers a run of at most 900 s.
            body: zRunBody.extend({
                maxGb: z.number().min(0.001).max(1).describe(
                    "The most browser traffic the run may use, in GB (for " +
                        "example 0.05). Traffic is the main cost, so this " +
                        "ceiling bounds the run's price; the run stops " +
                        "when it is reached.",
                ),
                // the vendor's own default, sent so the estimate and the run
                // always use the same number
                maxSteps: zRunBody.shape.maxSteps.unwrap().default(40),
                timeoutSec: z.number().int().min(10).max(900).describe(
                    "How long the run may take, in seconds (default and " +
                        "maximum 900).",
                ).optional(),
            }),
        },
    },
    // A run stops after `timeoutSec` (at most 900 s, the default) and may
    // wait up to 300 s in the queue first; 21 minutes covers both.
    timeouts: { requestMs: 30_000, runMs: 1_260_000, pollMs: 5_000 },
    usage: {
        /** ClearCote prices a run per GB of traffic plus per million agent
         *  tokens, both snapshotted per run and reported together as
         *  `costEur.total`. That total IS the quantity, metered in
         *  micro-euros (one-for-one with the receipt the provider
         *  `consolidate` claims, so the two agree by construction). */
        model: {
            kind: UsageModelKind.PER_UNIT,
            unit: Unit.CREDIT,
            label: "micro-euros",
            description: "the run's cost as ClearCote reports it: browser " +
                "traffic (EUR 1 per GB) plus the agent's model tokens",
            consumes: { credit: "default", amount: 1 },
        },
        /** The ceiling: `maxGb` of traffic at EUR 1/GB, plus EUR 0.0005 a
         *  step for the agent (a finished task averages about EUR 0.001 of
         *  tokens over 10-20 steps), up to `maxSteps` (default 40). */
        estimate: ({ data }) => ({
            counts: {
                "CREDIT": Math.round(
                    data.input.body.maxGb * 1_000_000 +
                        data.input.body.maxSteps * 500,
                ),
            },
        }),
        evidence: ({ data, utils }) => ({
            counts: {
                "CREDIT": Math.round(
                    (utils.json.optionalNum(data.output, "$.costEur.total") ??
                        0) * 1_000_000,
                ),
            },
        }),
    },
});
