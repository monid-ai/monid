import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

const CASES: Record<string, { input: RunInput; credits: number }> = {
    "waterberry#linkedin/profile": {
        input: { body: { handle: "satyanadella" } },
        credits: 1,
    },
    "waterberry#linkedin/company": {
        input: { body: { handle: "stripe" } },
        credits: 1,
    },
    "waterberry#google-maps/places": {
        input: { body: { query: "specialty coffee in Austin TX" } },
        credits: 1,
    },
    "waterberry#instagram/profile": {
        input: { body: { username: "natgeo" } },
        credits: 1,
    },
    "waterberry#tiktok/profile": {
        input: { body: { username: "tiktok" } },
        credits: 1,
    },
    "waterberry#reddit/subreddit": {
        input: { body: { url: "https://www.reddit.com/r/golang/" } },
        credits: 1,
    },
    "waterberry#amazon/product": {
        input: {
            body: {
                asin: "B0DS69HMN6",
                marketplace: "amazon.com",
                zip: "10001",
            },
        },
        credits: 1,
    },
    "waterberry#youtube/transcript": {
        input: { body: { video_id: "dQw4w9WgXcQ" } },
        credits: 1,
    },
};

Deno.test("waterberry: every endpoint settles 1 credit, estimates 1 credit, and relays full output untouched", async () => {
    const bundle = await testBundle();
    const waterberryIds = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("waterberry#")
    ).sort();
    assertEquals(waterberryIds, Object.keys(CASES).sort());

    const fixture = await loadFixture(`${FIXTURES}happy-1-credit.json`);
    for (const [id, spec] of Object.entries(CASES)) {
        const unit = await testSealedUnit(id);
        const est = await estimateEndpoint(unit, spec.input);
        assertEquals(est.credits, { default: spec.credits });

        const res = await runEndpoint({
            unit,
            input: spec.input,
            mode: "replay",
            fixture,
        });
        assertEquals(res.httpStatus, 200);
        assertEquals(res.isProviderError, false);
        assertEquals(res.usage, {
            credits: { default: spec.credits },
            evidence: { CREDIT: spec.credits },
        });
        assertEquals(res.output, fixture.calls[0].res.body);
    }
});

Deno.test("waterberry: miss (found: false) with X-Credits-Charged: 0 settles at zero and relays body", async () => {
    const fixture = await loadFixture(`${FIXTURES}miss-0-credit.json`);
    const unit = await testSealedUnit("waterberry#linkedin/profile");
    const res = await runEndpoint({
        unit,
        input: { body: { handle: "wb-nonexistent-profile-999999999" } },
        mode: "replay",
        fixture,
    });
    assertEquals(res.httpStatus, 200);
    assertEquals(res.isProviderError, false);
    assertEquals(res.usage, { credits: {}, evidence: { CREDIT: 0 } });
    assertEquals(res.output, fixture.calls[0].res.body);
});

Deno.test("waterberry: 401 provider error digests error envelope and settles at zero", async () => {
    const fixture = await loadFixture(`${FIXTURES}provider-error.json`);
    const unit = await testSealedUnit("waterberry#linkedin/company");
    const res = await runEndpoint({
        unit,
        input: { body: { handle: "stripe" } },
        mode: "replay",
        fixture,
    });
    assertEquals(res.httpStatus, 401);
    assertEquals(res.isProviderError, true);
    assertEquals(res.usage, { credits: {}, evidence: {} });
    const out = res.output as { code: string; message: string };
    assertEquals(out.code, "UNAUTHORIZED");
    assert(out.message.length > 0);
});

Deno.test({
    name:
        "waterberry live: LinkedIn profile & company settle 1 credit on match",
    ignore: liveSkip("waterberry"),
    fn: async () => {
        const pRes = await runEndpoint({
            unit: await testSealedUnit("waterberry#linkedin/profile"),
            input: { body: { handle: "satyanadella" } },
            mode: "live",
        });
        assertEquals(pRes.httpStatus, 200);
        assertEquals(pRes.isProviderError, false);
        assertEquals(pRes.usage.credits, { default: 1 });
        assertEquals((pRes.output as Record<string, Json>).found, true);

        const cRes = await runEndpoint({
            unit: await testSealedUnit("waterberry#linkedin/company"),
            input: { body: { handle: "stripe" } },
            mode: "live",
        });
        assertEquals(cRes.httpStatus, 200);
        assertEquals(cRes.isProviderError, false);
        assertEquals(cRes.usage.credits, { default: 1 });
        assertEquals((cRes.output as Record<string, Json>).found, true);
    },
});
