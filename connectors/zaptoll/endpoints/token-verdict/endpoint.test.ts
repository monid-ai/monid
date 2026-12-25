import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "zaptoll#token-verdict";
const DIR = fromFileUrl(new URL("./fixtures/", import.meta.url));
const PRICE = 0.02;

Deno.test(ID + " provenance: GET /v1/crypto/token-verdict", async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.request.method, "GET");
    assertEquals(
        unit.doc.request.url,
        "https://zaptoll.com/v1/crypto/token-verdict",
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
                queryParams: {
                    address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
                },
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

Deno.test(ID + " estimate: one call at the list price", async () => {
    const unit = await testSealedUnit(ID);
    const usage = await estimateEndpoint(unit, {
        queryParams: { address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN" },
    });
    assertEquals(usage.credits, { default: PRICE });
});

Deno.test(
    ID + " schema gate: invalid inputs fail, near twins pass",
    async () => {
        const unit = await testSealedUnit(ID);
        const rejected = [
            { queryParams: {} },
            { queryParams: { address: "" } },
            { queryParams: { address: "abc", chain: "tron" } },
            { queryParams: { address: "abc", kind: "coin" } },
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
            queryParams: {
                address: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN",
            },
        }, { queryParams: { address: "0xabc", chain: "base", kind: "token" } }];
        for (const input of passing) {
            assertEquals(
                (await estimateEndpoint(unit, input as never)).credits,
                { default: PRICE },
                JSON.stringify(input),
            );
        }
    },
);
