import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

/**
 * The FeedRows suite. The eight endpoints share one envelope, one meter and
 * one error shape, all declared in provider.ts, so the tests live here once
 * and run over the whole catalog. Each endpoint keeps its own recordings,
 * because replay matches the exact address with its query.
 */
const HERE = fromFileUrl(new URL("./", import.meta.url));

type Row = {
    happy: Record<string, Json>;
    rejected: Record<string, Json>[];
    accepted: Record<string, Json>;
};
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, Row>;
const PATHS = Object.keys(INPUTS);

const query = (queryParams: Record<string, Json>): RunInput => ({
    queryParams,
});
const recording = (path: string, name: string) =>
    loadFixture(
        `${HERE}endpoints/${path.replaceAll("/", "-")}/fixtures/${name}.json`,
    );
/** The list a page carries: `items`, or `products` on the Amazon lists. */
const rows = (output: Json): Json[] => {
    const data = (output as { data: Record<string, Json[]> }).data;
    return data.items ?? data.products;
};

Deno.test("feedrows: the catalog holds exactly the endpoints tested here", async () => {
    const bundle = await testBundle();
    assertEquals(
        Object.keys(bundle.endpoints).filter((id) => id.startsWith("feedrows#"))
            .sort(),
        PATHS.map((path) => `feedrows#${path}`).sort(),
    );
});

for (const path of PATHS) {
    const id = `feedrows#${path}`;
    const input = query(INPUTS[path].happy);

    Deno.test(`${id}: a page with rows settles one credit and hides the account fields`, async () => {
        const unit = await testSealedUnit(id);
        const fixture = await recording(path, "synthetic-happy");
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        // strict: a `mismatch` key would show that receipt and fold disagree
        assertEquals(result.usage, {
            credits: { default: 1 },
            evidence: { CREDIT: 1 },
        });
        const sent = fixture.calls[0].res.body as Record<string, Json>;
        assertEquals(result.output, {
            ...sent,
            meta: { request_id: "req_synthetic0000001" },
        });
        assert(rows(result.output as Json).length > 0);
    });

    Deno.test(`${id}: a page without rows settles nothing`, async () => {
        const unit = await testSealedUnit(id);
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture: await recording(path, "synthetic-empty"),
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage.credits, {});
        assertEquals(rows(result.output as Json), []);
    });

    Deno.test(`${id}: the estimate is one credit`, async () => {
        const unit = await testSealedUnit(id);
        assertEquals(await estimateEndpoint(unit, input), {
            credits: { default: 1 },
            evidence: { CREDIT: 1 },
        });
    });

    Deno.test(`${id}: the gate stops wrong and unknown parameters`, async () => {
        const unit = await testSealedUnit(id);
        const fixture = await recording(path, "synthetic-happy");
        for (const queryParams of INPUTS[path].rejected) {
            await assertRejects(
                () =>
                    runEndpoint({
                        unit,
                        input: query(queryParams),
                        mode: "replay",
                        fixture,
                    }),
                Error,
                "INVALID_INPUT",
            );
        }
        for (
            const queryParams of [
                INPUTS[path].accepted,
                { cursor: "synthetic-cursor" },
            ]
        ) {
            await assertInputAccepted({
                unit,
                input: query(queryParams),
                mode: "replay",
                fixture,
            });
        }
    });

    Deno.test({
        name: `${id} live (gated on FEEDROWS_CREDENTIALS_API_KEY)`,
        ignore: liveSkip("feedrows"),
        fn: async () => {
            const unit = await testSealedUnit(id);
            const result = await runEndpoint({ unit, input, mode: "live" });
            assertEquals(
                result.isProviderError,
                false,
                JSON.stringify(result.output).slice(0, 500),
            );
            const count = rows(result.output as Json).length;
            assert(count > 0, "a live page without rows");
            assertEquals(result.usage, {
                credits: { default: 1 },
                evidence: { CREDIT: 1 },
            });
            assertEquals(
                Object.keys((result.output as { meta: object }).meta),
                ["request_id"],
            );
        },
    });
}

/** [status, code, what the caller sees: true = retryable, false = final,
 *  null = the neutral provider_unavailable] */
const ERRORS: [number, string, boolean | null][] = [
    [400, "invalid_request", false],
    [400, "invalid_cursor", false],
    [404, "not_found", false],
    [404, "private", false],
    [404, "no_data", false],
    [422, "personal_profile", false],
    [422, "unsupported_link", false],
    [422, "source_closed", false],
    [502, "upstream_error", true],
    [502, "upstream_unreachable", true],
    [502, "upstream_timeout", true],
    [502, "facebook_refused", true],
    [504, "timeout", true],
    [401, "missing_key", null],
    [401, "invalid_key", null],
    [402, "out_of_credits", null],
    [429, "rate_limited", null],
    [429, "over_capacity", null],
    [429, "too_many_failures", null],
    [429, "free_limit", null],
    [503, "service_unavailable", null],
    [503, "internal_error", null],
    [502, "a_code_we_do_not_know", null],
];

Deno.test("feedrows: errors are free, and only those about the question keep their words", async () => {
    const path = "facebook/post-search";
    const unit = await testSealedUnit(`feedrows#${path}`);
    const happy = await recording(path, "synthetic-happy");
    for (const [status, code, seen] of ERRORS) {
        const fixture = await loadFixture(
            `${HERE}fixtures/synthetic-error.json`,
        );
        fixture.calls[0].req.url = happy.calls[0].req.url;
        fixture.calls[0].res.status = status;
        fixture.calls[0].res.body = {
            ok: false,
            error: { code, message: "See /api/v1/facebook/page-search." },
            meta: { request_id: "req_x", credits_charged: 0, credits_left: 7 },
        };
        const result = await runEndpoint({
            unit,
            input: query(INPUTS[path].happy),
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status, code);
        assertEquals(result.isProviderError, true, code);
        assertEquals(result.usage, { credits: {}, evidence: {} }, code);
        assertEquals(
            result.output,
            seen === null
                ? {
                    code: "provider_unavailable",
                    message: "Service temporarily unavailable. Retry later.",
                }
                : {
                    code,
                    message: "See /facebook/page-search.",
                    retryable: seen,
                },
            code,
        );
    }
});

Deno.test("feedrows: an error body without a code, and a success without a receipt", async () => {
    const path = "facebook/post-search";
    const unit = await testSealedUnit(`feedrows#${path}`);
    const input = query(INPUTS[path].happy);
    const broken = await recording(path, "synthetic-happy");
    broken.calls[0].res.status = 502;
    broken.calls[0].res.body = "Bad gateway";
    const failed = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: broken,
    });
    assertEquals(failed.output, {
        code: "provider_unavailable",
        message: "Service temporarily unavailable. Retry later.",
    });

    const noReceipt = await recording(path, "synthetic-happy");
    noReceipt.calls[0].res.body = { ok: true, data: { items: [] }, meta: {} };
    const settled = await runEndpoint({
        unit,
        input,
        mode: "replay",
        fixture: noReceipt,
    });
    assertEquals(settled.usage.credits, {});
});
