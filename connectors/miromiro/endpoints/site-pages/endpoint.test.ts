import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "miromiro#site/pages";
const URL_ = "https://resend.com";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID}: estimates the published rate`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { queryParams: { url: URL_ } }), {
        credits: {},
        evidence: { CREDIT: 0 },
    });
});

Deno.test(`${ID}: the gate rejects a missing or schemeless url and unknown or bad params`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const bad of [
            {},
            { url: "resend.com" },
            ...[{ framework: "tailwind" }, { render: true }].map((
                extra,
            ) => ({ url: URL_, ...extra })),
        ]
    ) {
        await assertRejects(
            () => estimateEndpoint(unit, { queryParams: bad } as RunInput),
            Error,
            "INVALID_INPUT",
            JSON.stringify(bad),
        );
    }
});

Deno.test({
    name: `${ID} live (gated on MIROMIRO_API_KEY)`,
    ignore: liveSkip("miromiro"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { url: URL_ } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(
            "usage" in (result.output as Record<string, Json>),
            false,
        );
    },
});
