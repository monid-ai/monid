import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "attiqolabs#identity-validate";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

Deno.test(`${ID} happy: charged_paise settles 10 and keeps full receipt`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { kind: "gstin", value: "27AAPFU0939F1ZV" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { RESULT: 1 },
    });
    assertEquals(result.output, fixture.calls[0].res.body);
});

Deno.test(`${ID} provider error: 401 bills nothing`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}provider-error.json`);
    const result = await runEndpoint({
        unit,
        input: { body: { kind: "gstin", value: "27AAPFU0939F1ZV" } },
        mode: "replay",
        fixture,
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID} wire contract: sends UUID Idempotency-Key and version/max_price_paise envelope`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const resBody = fixture.calls[0].res.body;
    const captured: {
        url: string;
        idempotencyKey: string | null;
        auth: string | null;
        body: unknown;
    }[] = [];
    const loaded = await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (url, init) => {
                const headers = new Headers(init?.headers);
                captured.push({
                    url: String(url),
                    idempotencyKey: headers.get("Idempotency-Key"),
                    auth: headers.get("Authorization"),
                    body: JSON.parse(String(init?.body)),
                });
                return Promise.resolve(Response.json(resBody, { status: 200 }));
            },
        }),
    }).load(unit);
    await loaded.run({ body: { kind: "gstin", value: "27AAPFU0939F1ZV" } });
    assertEquals(captured.length, 1);
    assertEquals(
        captured[0].url,
        "https://agent-store-vqtm.onrender.com/v1/run/in.identity.validate",
    );
    assertEquals(captured[0].auth, "Bearer test-key");
    assert(UUID_RE.test(captured[0].idempotencyKey ?? ""));
    assertEquals(captured[0].body, {
        version: 1,
        max_price_paise: 10,
        payload: { kind: "gstin", value: "27AAPFU0939F1ZV" },
    });
});

Deno.test(`${ID} schema gate: estimate and invalid kind`, async () => {
    const unit = await testSealedUnit(ID);
    const est = await estimateEndpoint(unit, {
        body: { kind: "gstin", value: "27AAPFU0939F1ZV" },
    });
    assertEquals(est.credits, { default: 10 });
    await assertRejects(
        () =>
            estimateEndpoint(unit, {
                body: { kind: "aadhaar", value: "123456789012" },
            }),
        Error,
        "INVALID_INPUT",
    );
});

Deno.test({
    name: `${ID} live (gated on ATTIQOLABS_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("attiqolabs"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: { body: { kind: "gstin", value: "27AAPFU0939F1ZV" } },
            mode: "live",
        });
        assertEquals(result.isProviderError, false);
        const out = result.output as Record<string, unknown>;
        assertEquals(typeof out.state, "string");
        assertEquals(typeof out.charged_paise, "number");
        if (out.state === "succeeded") {
            const res = out.result as Record<string, unknown>;
            const data = res.data as Record<string, unknown>;
            assertEquals(typeof data.valid, "boolean");
        }
    },
});
