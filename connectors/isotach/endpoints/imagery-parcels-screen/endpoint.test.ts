import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "isotach#v1/imagery/parcels/screen";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SHARED_FIXTURES = fromFileUrl(
    new URL("../../fixtures/", import.meta.url),
);
const INPUT = {
    "body": {
        "county_fips": 48453,
        "min_shift": 0.25,
        "peak_year": 2025,
        "limit": 5,
    },
};

Deno.test(`${ID} happy: replays recorded response and settles $0.01 per call`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}happy.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 0.01 },
        evidence: { CALL: 1 },
    });
    const body = result.output as Record<string, Json>;
    assert(body !== null && typeof body === "object");
    assert("indexed" in body, "expected indexed in response");
    assert("count" in body, "expected count in response");
    assert("parcels" in body, "expected parcels in response");
});

Deno.test(`${ID} provider error: 401 auth_invalid maps detail.error and bills zero`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${SHARED_FIXTURES}unauthorized-post.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "API key not recognised or revoked.",
        code: "auth_invalid",
        raw: {
            detail: {
                error: "auth_invalid",
                message: "API key not recognised or revoked.",
            },
        },
    });
});

Deno.test({
    name: `${ID} live (gated on ISOTACH_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("isotach"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, {
            credits: { default: 0.01 },
            evidence: { CALL: 1 },
        });
    },
});
