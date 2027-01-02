import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

const ID = "socialfetch#v2/instagram/profiles/{profile}";
const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
// a public profile, given by the operator in an environment variable
const LIVE_PROFILE = Deno.env.get("SOCIALFETCH_E2E_INSTAGRAM_HANDLE");

const asRecord = (value: Json | undefined): Record<string, Json> =>
    value as Record<string, Json>;

Deno.test(`${ID} happy (recorded): both extras returned, 3 credits`, async () => {
    const fixture = await loadFixture(`${FIXTURES}instagram-profile.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { profile: "nasa" },
            queryParams: { include: ["recentMedia", "about"] },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    // Social Fetch says 3 credits, and the endpoint's own model agrees
    assertEquals(result.usage.credits, { default: 3 });
    assertEquals(result.usage.evidence, {
        lookup: 1,
        recent_media: 1,
        about: 1,
    });
    assertEquals(result.usage.mismatch, undefined);
    const output = asRecord(result.output);
    const raw = asRecord(fixture.calls[0].res.body);
    assertEquals(output.data, raw.data);
    assertEquals(asRecord(output.meta).creditsCharged, undefined);
});

Deno.test(`${ID} an extra that comes back null is not charged (recorded body, about set to null in the test)`, async () => {
    // Built from the recorded fixture: about is nulled in memory, and
    // meta.creditsCharged is set to 2 to match, as the spec says an extra
    // that is not returned is not charged. The response itself was not
    // recorded this way.
    const fixture = structuredClone(
        await loadFixture(`${FIXTURES}instagram-profile.json`),
    );
    const body = asRecord(fixture.calls[0].res.body);
    asRecord(body.data).about = null;
    asRecord(body.meta).creditsCharged = 2;
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { profile: "nasa" },
            queryParams: { include: ["recentMedia", "about"] },
        },
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 2 });
    assertEquals(result.usage.evidence, {
        lookup: 1,
        recent_media: 1,
        about: 0,
    });
    assertEquals(result.usage.mismatch, undefined);
    assertEquals(asRecord(asRecord(result.output).data).about, null);
});

Deno.test(`${ID} include travels as one comma separated value`, async () => {
    const urls: string[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (input) => {
                urls.push(String(input instanceof Request ? input.url : input));
                return Promise.resolve(
                    new Response(
                        JSON.stringify({
                            data: {
                                lookupStatus: "not_found",
                                profile: null,
                                recentMedia: null,
                                about: null,
                            },
                            meta: {
                                requestId: "req_test",
                                creditsCharged: 1,
                                version: "v2",
                            },
                        }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        pathParams: {
            profile: "https://www.instagram.com/nasa/",
        },
        queryParams: { include: ["about", "recentMedia"] },
    });
    await loaded.run({ pathParams: { profile: "9999999999999999011" } });
    assertEquals(urls, [
        "https://api.socialfetch.dev/v2/instagram/profiles/" +
        "https%3A%2F%2Fwww.instagram.com%2Fnasa%2F" +
        "?include=about%2CrecentMedia",
        "https://api.socialfetch.dev/v2/instagram/profiles/9999999999999999011",
    ]);
});

Deno.test(`${ID} estimate: 1 credit plus 1 per extra asked for`, async () => {
    const unit = await testSealedUnit(ID);
    const profile = { profile: "nasa" };
    assertEquals(
        await estimateEndpoint(unit, { pathParams: profile }),
        {
            credits: { default: 1 },
            evidence: { lookup: 1, recent_media: 0, about: 0 },
        },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: profile,
            queryParams: { include: ["recentMedia"] },
        }),
        {
            credits: { default: 2 },
            evidence: { lookup: 1, recent_media: 1, about: 0 },
        },
    );
    assertEquals(
        await estimateEndpoint(unit, {
            pathParams: profile,
            queryParams: { include: ["recentMedia", "about"] },
        }),
        {
            credits: { default: 3 },
            evidence: { lookup: 1, recent_media: 1, about: 1 },
        },
    );
});

Deno.test(`${ID} schema gate: known extras only, strict query`, async () => {
    const unit = await testSealedUnit(ID);
    const bad: RunInput[] = [
        { pathParams: { profile: "" } },
        {
            pathParams: { profile: "nasa" },
            queryParams: { include: ["stories"] },
        },
        {
            pathParams: { profile: "nasa" },
            queryParams: { include: "recentMedia" },
        },
        {
            pathParams: { profile: "nasa" },
            queryParams: { tab: "reels" },
        },
    ];
    for (const input of bad) {
        await assertRejects(
            async () => await estimateEndpoint(unit, input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
});

Deno.test({
    name:
        `${ID} live (gated on SOCIALFETCH_CREDENTIALS_API_KEY and SOCIALFETCH_E2E_INSTAGRAM_HANDLE)`,
    ignore: liveSkip("socialfetch") || !LIVE_PROFILE,
    fn: async () => {
        assert(
            LIVE_PROFILE,
            "ignore gates on SOCIALFETCH_E2E_INSTAGRAM_HANDLE",
        );
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { profile: LIVE_PROFILE } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage.credits, { default: 1 });
        assertEquals(asRecord(result.output).meta !== undefined, true);
    },
});
