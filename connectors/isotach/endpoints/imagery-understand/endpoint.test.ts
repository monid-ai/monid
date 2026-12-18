import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "isotach#v1/imagery/understand";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SHARED_FIXTURES = fromFileUrl(
    new URL("../../fixtures/", import.meta.url),
);
const INPUT = {
    "body": {
        "lat": 40.0885,
        "lon": -82.7712,
        "radius_m": 220,
        "native_gsd": true,
        "question":
            "What is the roof material and condition, and is construction complete?",
        "correlate": true,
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
    assert("understand_id" in body, "expected understand_id in response");
    assert("answer" in body, "expected answer in response");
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
