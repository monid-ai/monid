import { assertEquals, assertRejects } from "@std/assert";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    liveSkip,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import {
    capture,
    fixture,
    OWNED,
    RECORDED_ID,
    withLiveSandbox,
} from "../../sandbox_test_support.ts";

const ID = "runcloud#read-sandbox-file";
const P = { sandboxId: RECORDED_ID };

const read = async (path: string, name: string) => {
    const recorded = await fixture(name);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: { pathParams: P, body: { path } },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    return { recorded, result };
};

Deno.test(`${ID}: a recorded read returns the base64 bytes, free`, async () => {
    const { recorded, result } = await read(
        "/tmp/monid/hello.txt",
        "sandbox-read-file",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, recorded.calls[0].res.body);
    assertEquals(
        atob(String((result.output as Record<string, string>).content)),
        "hello from monid\n",
    );
    // a read only looks: no reconcile mark
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID}: a missing file's 200 {error} settles as a 404, zero usage`, async () => {
    const { recorded, result } = await read(
        "/tmp/monid/missing.txt",
        "sandbox-read-file-missing",
    );
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, recorded.calls[0].res.body);
});

Deno.test(`${ID}: a directory's 200 {error} settles as a 422`, async () => {
    const { result } = await read("/tmp/monid", "sandbox-read-file-directory");
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: the wire carries op read beside the caller's fields`, async () => {
    const { engine, sent } = capture(200, { content: "", eof: true });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        pathParams: P,
        body: { path: "/tmp/a", offset: 6, length: 3 },
    });
    assertEquals(sent[0].body, {
        path: "/tmp/a",
        offset: 6,
        length: 3,
        op: "read",
    });
});

Deno.test(`${ID}: the gate refuses a chunk over 512 KiB and a negative offset`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: RunInput[] = [
        { pathParams: P, body: { path: "/tmp/a", length: 524_289 } },
        { pathParams: P, body: { path: "/tmp/a", offset: -1 } },
        { pathParams: P, body: { path: "/tmp/a", op: "write" } },
        { pathParams: P, body: {} },
    ];
    for (const input of inputs) {
        await assertRejects(
            () =>
                runEndpoint({ unit, input, mode: "replay", resources: OWNED }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        input: { pathParams: P, body: { path: "/tmp/a", length: 524_288 } },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test({
    name: `${ID} live (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        await withLiveSandbox(async (sandboxId, owned) => {
            const result = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: {
                    pathParams: { sandboxId },
                    body: { path: "/etc/hostname" },
                },
                mode: "live",
                resources: owned,
            });
            assertEquals(result.isProviderError, false);
            const out = result.output as Record<string, unknown>;
            assertEquals(typeof out.content, "string");
            assertEquals(typeof out.size, "number");
            const missing = await runEndpoint({
                unit: await testSealedUnit(ID),
                input: { pathParams: { sandboxId }, body: { path: "/nope/x" } },
                mode: "live",
                resources: owned,
            });
            assertEquals(missing.httpStatus, 404);
        });
    },
});
