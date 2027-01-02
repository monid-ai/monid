import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ROW: OwnedResource = {
    resource: "phron/sandbox",
    externalId: "sbx-1",
    data: { name: "demo", vcpus: 2, memoryGib: 4 },
};

Deno.test("phron#delete-sandbox: the upstream answer passes through, no charge per call", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#delete-sandbox"),
        input: { body: { "sandboxId": "sbx-1" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-delete-sandbox.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, {
        "sandbox": {
            "id": "sbx-1",
            "name": "demo",
            "location": "fsn1",
            "state": "SANDBOX_STATE_DELETING",
            "size": { "vcpus": 2, "memoryGib": 4 },
            "costToDate": "0.0031",
            "currency": "USD",
        },
    });
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#delete-sandbox: a Sandbox of another workspace is a 404, nothing sent", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#delete-sandbox"),
        input: { body: { "sandboxId": "sbx-1" } },
        // no fixture: an upstream call would fail the test
        mode: "replay",
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#delete-sandbox: a refusal is data and costs nothing", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#delete-sandbox"),
        input: { body: { sandboxId: "sbx-1" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-refused.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#delete-sandbox: the schema gate", async () => {
    const unit = await testSealedUnit("phron#delete-sandbox");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { sandboxId: "" } },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { sandboxId: "sbx-1" } },
        mode: "replay",
        resources: [ROW],
    });
});

Deno.test({
    name: "phron#delete-sandbox live (spends nothing)",
    ignore: liveSkip("phron", ["clientId", "clientSecret"]),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("phron#delete-sandbox"),
            input: {
                body: { sandboxId: "00000000-0000-0000-0000-000000000000" },
            },
            mode: "live",
            resources: [{
                ...ROW,
                externalId: "00000000-0000-0000-0000-000000000000",
            }],
        });
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
