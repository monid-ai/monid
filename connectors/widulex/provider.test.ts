import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** One happy-path case per endpoint, replayed from the recorded fixture. */
const cases: Array<{
    tool: string;
    input: Json;
    expect: Record<string, Json>;
}> = [
    {
        tool: "saero_statistics",
        input: {},
        expect: {
            source: "saero.widulex.xyz",
            "stats.median": 17.94,
            "window.key": "7d",
            "tier.k": "10k",
        },
    },
    {
        tool: "saero_top_positions",
        input: { limit: 2 },
        expect: {
            source: "saero.widulex.xyz",
            "positions.0.id": 4043,
            total_matching: 3901,
            sort: "apr",
        },
    },
    {
        tool: "saero_position",
        input: { id: 11935, detail: true },
        expect: {
            source: "saero.widulex.xyz",
            "position.id": 11935,
            "position.apr_pct": 34.46,
            "window.key": "7d",
        },
    },
    {
        tool: "saero_top_owners",
        input: { limit: 2 },
        expect: {
            source: "saero.widulex.xyz",
            "owners.0.owner": "0x5907fff0d2706577d169d9035ada5482d469ca72",
            total_matching: 1647,
            sort: "size",
        },
    },
    {
        tool: "metric_summary",
        input: {},
        expect: {
            source: "metric.widulex.xyz",
            "summary.tvl_end_usd": 4174597.8,
            "window.days": 30,
            "meta.chain": "Base",
        },
    },
    {
        tool: "metric_top_lps",
        input: { limit: 2 },
        expect: {
            source: "metric.widulex.xyz",
            "addresses.0.address": "0x06a75ec1fd73c61569b43308759068e4f7785462",
            total_matching: 685,
            sort: "apr",
        },
    },
    {
        tool: "metric_address",
        input: { address: "0x06a75ec1fd73c61569b43308759068e4f7785462" },
        expect: {
            source: "metric.widulex.xyz",
            earned_usd: 1741.09,
            apr_pct: 132.2934,
        },
    },
    {
        tool: "metric_pool",
        input: { pool: "0x958bab08945eb575b08c3073e52fd430dac3b0fc" },
        expect: {
            source: "metric.widulex.xyz",
            pair: "WETH/CBBTC",
            tvl_end_usd: 850544.04,
        },
    },
    {
        tool: "perpcity_summary",
        input: {},
        expect: {
            source: "perpcity.widulex.xyz",
            "totals.volume_usd": 1749840.67,
            "totals.fills": 34725,
        },
    },
    {
        tool: "perpcity_daily",
        input: { limit: 2 },
        expect: {
            source: "perpcity.widulex.xyz",
            "days.0.day": "2026-12-30",
            "range.from": "2026-12-30",
        },
    },
    {
        tool: "perpcity_markets",
        input: { limit: 2 },
        expect: {
            source: "perpcity.widulex.xyz",
            "markets.0.ticker": "ELON-POSTS",
            sort: "volume_usd",
        },
    },
];

/** Read a dotted path out of a JSON value. */
function at(value: Json, path: string): Json | undefined {
    let cursor: Json | undefined = value;
    for (const key of path.split(".")) {
        if (cursor === null || cursor === undefined) return undefined;
        if (Array.isArray(cursor)) {
            cursor = cursor[Number(key)];
        } else if (typeof cursor === "object") {
            cursor = (cursor as Record<string, Json>)[key];
        } else {
            return undefined;
        }
    }
    return cursor;
}

for (const c of cases) {
    Deno.test(`widulex#mcp/${c.tool}: parses the MCP tool result and bills $0.02`, async () => {
        const unit = await testSealedUnit(`widulex#mcp/${c.tool}`);
        const fixture = await loadFixture(`${fixturesDir}${c.tool}.json`);
        const result = await runEndpoint({
            unit,
            input: { body: c.input },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        assertEquals(result.usage, {
            credits: { default: 0.02 },
            evidence: { CALL: 1 },
        });
        const output = result.output as Record<string, Json>;
        assertEquals(typeof output, "object");
        assertEquals("raw" in output, false);
        for (const [path, expected] of Object.entries(c.expect)) {
            assertEquals(at(output, path), expected, `${c.tool} ${path}`);
        }
    });
}

Deno.test("widulex: required arguments are enforced before the wire", async () => {
    const position = await testSealedUnit("widulex#mcp/saero_position");
    const positionFixture = await loadFixture(
        `${fixturesDir}saero_position.json`,
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit: position,
                input: { body: {} },
                mode: "replay",
                fixture: positionFixture,
            }),
        Error,
        "INVALID_INPUT",
    );

    const address = await testSealedUnit("widulex#mcp/metric_address");
    const addressFixture = await loadFixture(
        `${fixturesDir}metric_address.json`,
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit: address,
                input: { body: {} },
                mode: "replay",
                fixture: addressFixture,
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test("widulex: unknown enum value and out-of-range limit are rejected", async () => {
    const unit = await testSealedUnit("widulex#mcp/saero_top_positions");
    const fixture = await loadFixture(`${fixturesDir}saero_top_positions.json`);
    const rejected: Json[] = [
        { window: "1y" },
        { limit: 0 },
        { limit: 201 },
        { sort: "sharpe" },
    ];
    for (const body of rejected) {
        await assertRejects(
            () =>
                runEndpoint({
                    unit,
                    input: { body },
                    mode: "replay",
                    fixture,
                }),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body),
        );
    }
});
