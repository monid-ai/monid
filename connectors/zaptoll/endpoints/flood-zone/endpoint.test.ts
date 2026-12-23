import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "zaptoll#flood-zone";
const DIR = fromFileUrl(new URL("./fixtures/", import.meta.url));
const PRICE = 0.01;

Deno.test(ID + " provenance: GET /v1/property/flood-zone", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.request.method, "GET");
    assertEquals(
        unit.doc.request.url,
        "https://zaptoll.com/v1/property/flood-zone",
    );
});

Deno.test(
    ID + " happy (recorded): settles at ZapToll credits_charged receipt",
    async () => {
        const unit = await testSealedUnit(ID);
        const fixture = await loadFixture(DIR + "happy.json");
        const result = await runEndpoint({
            unit,
            input: {
                queryParams: { address: "233 S Wacker Dr, Chicago, IL 60606" },
            },
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.isProviderError, false);
        const body = fixture.calls[0].res.body as { credits_charged: number };
        assertEquals(result.usage.credits, {
            default: body.credits_charged / 1000,
        });
        assertEquals(body.credits_charged / 1000, PRICE);
        assertEquals(result.output, fixture.calls[0].res.body);
    },
);

Deno.test(ID + " coordinates (recorded): settles at the receipt", async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(DIR + "coords.json");
    const result = await runEndpoint({
        unit,
        input: { queryParams: { lat: 29.9511, lon: -90.0715 } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage.credits, { default: 0.01 });
});

Deno.test(ID + " estimate: one call at the list price", async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, {
        queryParams: { address: "233 S Wacker Dr, Chicago, IL 60606" },
    });
    assertEquals(usage.credits, { default: PRICE });
});

Deno.test(
    ID + " schema gate: invalid inputs fail, near twins pass",
    async () => {
        const unit = await testSealedUnit(ID);
        const rejected = [
            { queryParams: { lat: "41.8" } },
            { queryParams: { lat: 91 } },
            { queryParams: { lon: -181 } },
            { queryParams: { address: "" } },
        ];
        for (const input of rejected) {
            await assertRejects(
                () => estimateEndpoint(unit, input as never),
                Error,
                "INVALID_INPUT",
                JSON.stringify(input),
            );
        }
        const passing = [{
            queryParams: { address: "233 S Wacker Dr, Chicago, IL 60606" },
        }, { queryParams: { lat: 41.8781, lon: -87.6298 } }];
        for (const input of passing) {
            assertEquals(
                (await estimateEndpoint(unit, input as never)).credits,
                { default: PRICE },
                JSON.stringify(input),
            );
        }
    },
);
