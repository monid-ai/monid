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

Deno.test("phron#read-file: the upstream answer passes through, no charge per call", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#read-file"),
        input: { body: { "sandboxId": "sbx-1", "path": "a.txt" } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-read-file.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { "text": "a", "nextOffset": "1" });
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#read-file: a Sandbox of another workspace is a 404, nothing sent", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#read-file"),
        input: { body: { "sandboxId": "sbx-1", "path": "a.txt" } },
        // no fixture: an upstream call would fail the test
        mode: "replay",
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#read-file: a refusal is data and costs nothing", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#read-file"),
        input: { body: { sandboxId: "sbx-1", path: "a", maxBytes: 1048576 } },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-refused.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("phron#read-file: the schema gate", async () => {
    const unit = await testSealedUnit("phron#read-file");
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: {
                    body: { sandboxId: "sbx-1", path: "a", maxBytes: 1048577 },
                },
                mode: "replay",
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { sandboxId: "sbx-1", path: "a", maxBytes: 1048576 } },
        mode: "replay",
        resources: [ROW],
    });
});

Deno.test({
    name: "phron#read-file live (spends nothing)",
    ignore: liveSkip("phron", ["clientId", "clientSecret"]),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit("phron#read-file"),
            input: {
                body: {
                    sandboxId: "00000000-0000-0000-0000-000000000000",
                    path: "a",
                },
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
