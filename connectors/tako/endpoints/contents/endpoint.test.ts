import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "tako#v1/contents";
const chains = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const CARD_URL = "https://tako.com/card/VBpes92S3GXoj93cVYyG/";

/** Dollars as whole micro-dollars, so float sums compare exactly. */
const micros = (usd: number | undefined) => Math.round((usd ?? 0) * 1e6);

async function run(fixture: string, body: Json) {
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture: await loadFixture(`${chains}${fixture}`),
    });
}

/** One 200 answer with `upstream` as its body. */
async function answer(upstream: Json, body: Json) {
    const fixture: Fixture = {
        name: "in-memory",
        description: "A test's own answer.",
        calls: [{
            req: { method: "POST", url: "{{request.url}}" },
            res: { status: 200, body: upstream },
        }],
    };
    return await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { body },
        mode: "replay",
        fixture,
    });
}

/** A recorded answer's body, with `usage` removed (no receipt). */
async function withoutUsage(fixture: string): Promise<Record<string, Json>> {
    const { calls } = await loadFixture(`${chains}${fixture}`);
    const { usage: _usage, ...rest } = calls[0].res.body as Record<
        string,
        Json
    >;
    return rest;
}

const EXPORT = { url: CARD_URL, max_cost_usd: 0.05 };

Deno.test("tako#v1/contents bills Tako's receipt and strips usage from the output", async () => {
    const cases: Array<[string, number, Record<string, number>]> = [
        ["recorded-contents-inline-rows.json", 0.00137, {
            call: 1,
            metered: 37,
        }],
        // the per-unit charge is only in the receipt
        ["recorded-contents-variable-cost.json", 0.015, {
            call: 1,
            metered: 1_400,
        }],
        ["recorded-contents-url.json", 0.00101, { call: 1, metered: 1 }],
        ["recorded-contents-web-page.json", 0.001, { call: 1 }],
    ];
    for (const [fixture, receipt, evidence] of cases) {
        const result = await run(fixture, EXPORT);
        assertEquals(result.isProviderError, false, fixture);
        assertEquals(
            result.usage,
            { credits: { default: receipt }, evidence },
            fixture,
        );
        const output = result.output as Record<string, unknown>;
        assertEquals("usage" in output, false, fixture);
        assertEquals((output.contents as unknown[]).length, 1, fixture);
    }
});

Deno.test("tako#v1/contents bills nothing for a $0 receipt (quote_only)", async () => {
    const result = await run("recorded-contents-quote.json", {
        url: CARD_URL,
        quote_only: true,
        max_cost_usd: 1,
    });

    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals("usage" in (result.output as object), false);
});

Deno.test("tako#v1/contents without a receipt bills the delivered items, never a quote", async () => {
    const cases: Array<[string, Json, number]> = [
        [
            "inline rows",
            await withoutUsage("recorded-contents-inline-rows.json"),
            1_370,
        ],
        // Per-unit data is only in the receipt: billed short.
        [
            "per-unit card",
            await withoutUsage("recorded-contents-variable-cost.json"),
            1_010,
        ],
        // A quote carries a price ($0.051), not a charge.
        ["quote", await withoutUsage("recorded-contents-quote.json"), 0],
        ["no contents list", { request_id: "r" }, 0],
        ["not an object", [], 0],
    ];
    for (const [label, upstream, paid] of cases) {
        const result = await answer(upstream, EXPORT);
        assertEquals(micros(result.usage.credits.default), paid, label);
    }
});

Deno.test("tako#v1/contents holds max_cost_usd, at least the base price, and nothing for quote_only", async () => {
    const unit = await testSealedUnit(ID);
    const cases: Array<[string, Json, number]> = [
        ["cap 0.5", { url: CARD_URL, max_cost_usd: 0.5 }, 500_000],
        ["cap at the base", { url: CARD_URL, max_cost_usd: 0.001 }, 1_000],
        ["cap 0", { url: CARD_URL, max_cost_usd: 0 }, 1_000],
        // 0.07 / 0.00001 is 7000.000000000001 in floating point.
        ["cap 0.07", { url: CARD_URL, max_cost_usd: 0.07 }, 70_000],
        ["quote_only", {
            url: CARD_URL,
            quote_only: true,
            max_cost_usd: 1,
        }, 0],
    ];
    for (const [label, body, held] of cases) {
        const usage = await estimateEndpoint(unit, { body });
        assertEquals(micros(usage.credits.default), held, label);
    }
});

Deno.test("tako#v1/contents requires max_cost_usd (null too) and a url, rejects zdr, takes quote_only, premium and a cap of 0", async () => {
    const unit = await testSealedUnit(ID);
    const rejected: Json[] = [
        { url: CARD_URL },
        { url: CARD_URL, max_cost_usd: null },
        { url: "", max_cost_usd: 1 },
        { url: CARD_URL, max_cost_usd: -0.001 },
        { url: CARD_URL, max_cost_usd: 1, zdr: true },
    ];
    for (const body of rejected) {
        await assertRejects(
            () => runEndpoint({ unit, input: { body }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
    const accepted: Json[] = [
        { url: CARD_URL, max_cost_usd: 0 },
        { url: CARD_URL, max_cost_usd: 1, quote_only: true },
        { url: CARD_URL, max_cost_usd: 1, premium: true },
    ];
    for (const body of accepted) {
        await run("recorded-contents-quote.json", body);
    }
});

Deno.test("tako#v1/contents relays Tako's refusals as sent, unbilled", async () => {
    const cases: Array<[string, number, string]> = [
        ["recorded-cost-cap-exceeded.json", 422, "COST_CAP_EXCEEDED"],
        ["recorded-web-page-not-found.json", 404, "NOT_FOUND"],
        ["recorded-export-forbidden.json", 403, "FORBIDDEN"],
    ];
    for (const [fixture, status, errorType] of cases) {
        const { calls } = await loadFixture(`${chains}${fixture}`);
        const result = await run(fixture, EXPORT);
        assertEquals(result.httpStatus, status, fixture);
        assertEquals(result.providerHttpStatus, undefined, fixture);
        assertEquals(result.isProviderError, true, fixture);
        assertEquals(result.usage, { credits: {}, evidence: {} }, fixture);
        assertEquals(result.output, calls[0].res.body, fixture);
        assertEquals(
            (result.output as Record<string, unknown>).error_type,
            errorType,
        );
    }
});

Deno.test("tako#v1/contents sends inline mode by default", async () => {
    let sent: unknown;
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (_input, init) => {
                sent = JSON.parse(String(init?.body));
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            request_id: "r",
                            contents: [],
                            usage: { total_cost_usd: 0.001 },
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    }).load(await testSealedUnit(ID));
    await loaded.run({ body: { url: CARD_URL, max_cost_usd: 0.01 } });

    assertEquals(sent, {
        url: CARD_URL,
        mode: "inline",
        max_cost_usd: 0.01,
    });
});

Deno.test({
    name: "tako#v1/contents live (gated on TAKO_API_KEY)",
    ignore: liveSkip("tako"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    url: "https://en.wikipedia.org/wiki/Unemployment",
                    mode: "inline",
                    max_chars: 2_000,
                    max_cost_usd: 0.01,
                },
            },
            mode: "live",
        });

        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        const settled = result.usage.credits.default;
        assert(
            typeof settled === "number" && settled > 0 && settled <= 0.01,
            `settled ${settled} outside (0, max_cost_usd]`,
        );
        assert(!("usage" in (result.output as Record<string, unknown>)));
    },
});
