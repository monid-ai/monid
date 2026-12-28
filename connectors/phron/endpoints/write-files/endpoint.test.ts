import { assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ROW: OwnedResource = {
    resource: "phron/sandbox",
    externalId: "sbx-1",
    data: { name: "demo", vcpus: 2, memoryGib: 4 },
};

Deno.test("phron#write-files: the upstream answer passes through, no charge per call", async () => {
    const fixtures = fromFileUrl(new URL("../../fixtures/", import.meta.url));
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#write-files"),
        input: {
            body: {
                "sandboxId": "sbx-1",
                "files": [{ "path": "a.txt", "text": "a" }],
            },
        },
        mode: "replay",
        fixture: await loadFixture(`${fixtures}synthetic-write-files.json`),
        resources: [ROW],
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.output, { "filesWritten": 1, "bytesWritten": "1" });
    assertEquals(result.usage.credits, {});
});

Deno.test("phron#write-files: a Sandbox of another workspace is a 404, nothing sent", async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit("phron#write-files"),
        input: {
            body: {
                "sandboxId": "sbx-1",
                "files": [{ "path": "a.txt", "text": "a" }],
            },
        },
        // no fixture: an upstream call would fail the test
        mode: "replay",
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});
