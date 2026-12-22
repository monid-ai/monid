import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";

/**
 * Fiber's provider-level shared chains (fixture strategy v2): one file per
 * response shape that more than one endpoint answers; `{{request.url}}`
 * binds to the endpoint under test.
 */
export const SHARED_FIXTURES = fromFileUrl(
    new URL("./fixtures/", import.meta.url),
);

/**
 * What a caller sees for a recorded Fiber 2xx body: the body without the
 * receipt (`chargeInfo`, plucked by `consolidate`), `advice` (plucked by
 * `output.fromResponse`) and every `custom_data` (Fiber organization data,
 * omitted by `output.fromResponse`). Happy tests deep-equal the run output
 * with it, so a dropped row, a lost field or a leaked billing field fails.
 */
export function presented(body: Json): Json {
    const { chargeInfo: _receipt, advice: _advice, ...rest } = body as Record<
        string,
        Json
    >;
    return withoutCustomData(rest);
}

/** `presented`, plus the `servedFromCache` flag a found live lookup gets. */
export function presentedLive(body: Json, servedFromCache: boolean): Json {
    const shown = presented(body) as { output: Record<string, Json> };
    return { ...shown, output: { ...shown.output, servedFromCache } };
}

function withoutCustomData(value: Json): Json {
    if (Array.isArray(value)) return value.map(withoutCustomData);
    if (value === null || typeof value !== "object") return value;
    return Object.fromEntries(
        Object.entries(value)
            .filter(([key]) => key !== "custom_data")
            .map(([key, v]) => [key, withoutCustomData(v)]),
    );
}
