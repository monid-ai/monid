import { z } from "zod";

/**
 * /v1/chart query params — mirrors the vendor OpenAPI
 * (https://docs.chartquery.com). Optionality only; strict, so an unknown key is rejected.
 * `share` is not an input: the endpoint always sends it.
 */
export const zChartqueryChartQueryParams = z.strictObject({
    query: z.string().min(2).describe(
        'Chart.js config as JSON, e.g. {"type":"bar","data":{"labels":["Q1","Q2"],"datasets":[{"data":[3,5]}]}}.',
    ),
    version: z.string().regex(/^4(?:\.[0-9]+){0,2}$/).describe(
        "Chart.js version, 4.x only. Defaults to the installed version.",
    ).optional(),
});
