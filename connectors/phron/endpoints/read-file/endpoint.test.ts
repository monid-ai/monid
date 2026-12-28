import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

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
    assertEquals(result.usage.credits, {});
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
