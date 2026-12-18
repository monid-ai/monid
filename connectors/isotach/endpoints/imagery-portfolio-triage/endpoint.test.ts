import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "isotach#v1/imagery/portfolio/triage";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SHARED_FIXTURES = fromFileUrl(
    new URL("../../fixtures/", import.meta.url),
);
const INPUT = {
    "body": {
        "vertical": "finance",
        "run_change_check": true,
        "sites": [
            {
                "site_id": "ind_new_albany",
                "label": "New Albany OH Industrial",
                "lat": 40.0885,
                "lon": -82.7712,
                "radius_m": 250,
                "since_date": "2018-01-01T00:00:00Z",
            },
        ],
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
    assert("vertical" in body, "expected vertical in response");
    assert("total_sites" in body, "expected total_sites in response");
    assert("sites" in body, "expected sites in response");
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
