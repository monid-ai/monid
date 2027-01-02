import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    assertInputAccepted,
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "miromiro#design-md";
const URL_ = "https://resend.com";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test(`${ID}: estimates the published rate, plus 5 with render`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(await estimateEndpoint(unit, { queryParams: { url: URL_ } }), {
        credits: { default: 20 },
        evidence: { CREDIT: 20 },
    });
    assertEquals(
        await estimateEndpoint(unit, {
            queryParams: { url: URL_, render: true },
        }),
        { credits: { default: 25 }, evidence: { CREDIT: 25 } },
    );
});

Deno.test(`${ID}: the gate rejects a missing or schemeless url and unknown or bad params`, async () => {
    const unit = await testSealedUnit(ID);
    for (
        const bad of [
            {},
            { url: "resend.com" },
            ...[{ format: "yaml" }, { screenshot: true }].map((extra) => ({
                url: URL_,
                ...extra,
            })),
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

Deno.test(`${ID}: the documented variants pass the gate`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const variants: Record<string, Json>[] = [{ format: "md", theme: "dark" }];
    for (const extra of variants) {
        await assertInputAccepted({
            unit,
            input: {
                queryParams: { url: URL_, ...extra },
            },
            mode: "replay",
            fixture,
        });
    }
});

Deno.test(`${ID}: format=md is the file itself and settles the list rate`, async () => {
    const fixture = await loadFixture(`${FIXTURES}md.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { queryParams: { url: URL_, format: "md" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(typeof result.output, "string");
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(result.usage, {
        credits: { default: 20 },
        evidence: { CREDIT: 20 },
    });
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
