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

const ID = "runcloud#write-sandbox-file";
const P = { sandboxId: RECORDED_ID };
const HELLO = "aGVsbG8gZnJvbSBtb25pZAo="; // "hello from monid\n"

Deno.test(`${ID}: a recorded write is acknowledged, free, and marks a reconcile`, async () => {
    const recorded = await fixture("sandbox-write-file");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: P,
            body: { path: "/tmp/monid/hello.txt", content: HELLO },
        },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, { next_offset: 17 });
    assertEquals(result.resources?.reconciles?.length, 1);
});

Deno.test(`${ID}: the wire carries op write beside the caller's fields`, async () => {
    const { engine, sent } = capture(200, { next_offset: 3 });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({
        pathParams: P,
        body: { path: "/tmp/x.sh", content: "YWJj", mode: 493 },
    });
    assertEquals(
        sent[0].url,
        "https://api.run.cloud/run-cloud/sandboxes/" + RECORDED_ID + "/fs",
    );
    assertEquals(sent[0].body, {
        path: "/tmp/x.sh",
        content: "YWJj",
        mode: 493,
        op: "write",
    });
});

Deno.test(`${ID}: a 200 {error} for a permission error settles as a 403, zero usage`, async () => {
    const recorded = await fixture("synthetic-sandbox-write-permission-denied");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: "sbx_1" },
            body: { path: "/etc/locked", content: "YWJj" },
        },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, recorded.calls[0].res.body);
    assertEquals(result.resources, undefined);
});

Deno.test(`${ID}: the gate refuses non-base64 content, a caller-set op and a bad mode`, async () => {
    const unit = await testSealedUnit(ID);
    const inputs: RunInput[] = [
        { pathParams: P, body: { path: "/tmp/a", content: "not base64!" } },
        {
            pathParams: P,
            body: { path: "/tmp/a", content: "YWJj", op: "read" },
        },
        {
            pathParams: P,
            body: { path: "/tmp/a", content: "YWJj", mode: 4096 },
        },
        { pathParams: P, body: { path: "", content: "YWJj" } },
        { pathParams: P, body: { path: "tmp/a", content: "YWJj" } },
        { pathParams: P, body: { path: "/tmp/a", content: "abc" } },
        { pathParams: P, body: { path: "/tmp/a", content: "YW=j" } },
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
        input: {
            pathParams: P,
            body: { path: "/tmp/a", content: "YWJj", mode: 4095, offset: 0 },
        },
        mode: "replay",
        resources: OWNED,
    });
});

Deno.test(`${ID}: a chunk at an offset keeps the bytes before it (truncate false on the wire)`, async () => {
    const recorded = await fixture("sandbox-write-file-offset");
    // the live chain: AAAA, then BBBB at offset 4 made the file AAAABBBB
    assertEquals(recorded.calls[0].req.body, {
        path: "/tmp/monid/f.txt",
        content: "QkJCQg==",
        offset: 4,
        op: "write",
        truncate: false,
    });
    const { engine, sent } = capture(200, { next_offset: 8 });
    const loaded = await engine.load(await testSealedUnit(ID));
    const input = (body: Record<string, unknown>) => ({
        pathParams: P,
        body: { path: "/tmp/a", content: "QkJCQg==", ...body },
    });
    await loaded.run(input({ offset: 4 }));
    await loaded.run(input({}));
    await loaded.run(input({ offset: 4, truncate: true }));
    assertEquals(
        sent.map((req) => (req.body as Record<string, unknown>).truncate),
        [
            false,
            undefined,
            true,
        ],
    );
});

Deno.test(`${ID}: the status comes from the error's reason, never from the path`, async () => {
    const cases: [string, string, number][] = [
        ["/tmp/no such file", "is a directory", 422],
        ["/tmp/a: permission denied", "is a directory", 422],
        ["/tmp/permission denied", "no such file or directory", 404],
        ["/tmp/no such file", "permission denied", 403],
    ];
    for (const [path, reason, status] of cases) {
        const { engine } = capture(200, { error: `open ${path}: ${reason}` });
        const loaded = await engine.load(await testSealedUnit(ID));
        const result = await loaded.run({
            pathParams: P,
            body: { path, content: "YWJj" },
        });
        assertEquals(result.httpStatus, status, `${path}: ${reason}`);
    }
});

Deno.test(`${ID}: "operation not permitted" settles as a 403, zero usage`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: "sbx_1" },
            body: { path: "/sys/x", content: "YWJj" },
        },
        mode: "replay",
        fixture: await fixture("synthetic-sandbox-write-not-permitted"),
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test(`${ID}: content that decodes to more than 512 KiB is refused before the wire; exactly 512 KiB goes`, async () => {
    const full = "A".repeat(699_048) + "AA==";
    const over = "A".repeat(699_052);
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: { pathParams: P, body: { path: "/tmp/a", content: over } },
        mode: "replay",
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 413);
    assertEquals(result.timing.attempts, 0);
    const { engine, sent } = capture(200, { next_offset: 524_288 });
    const loaded = await engine.load(unit);
    const ok = await loaded.run({
        pathParams: P,
        body: { path: "/tmp/a", content: full },
    });
    assertEquals(ok.httpStatus, 200);
    assertEquals(sent.length, 1);
});

Deno.test({
    name:
        `${ID} live: a chunk at an offset keeps the bytes before it (gated on RUNCLOUD_API_KEY)`,
    ignore: liveSkip("runcloud"),
    fn: async () => {
        await withLiveSandbox(async (sandboxId, owned) => {
            const write = async (body: Record<string, unknown>) =>
                await runEndpoint({
                    unit: await testSealedUnit(ID),
                    input: {
                        pathParams: { sandboxId },
                        body: { path: "/tmp/monid/f.txt", ...body },
                    },
                    mode: "live",
                    resources: owned,
                });
            assertEquals((await write({ content: btoa("AAAA") })).output, {
                next_offset: 4,
            });
            assertEquals(
                (await write({ content: btoa("BBBB"), offset: 4 })).output,
                { next_offset: 8 },
            );
            const read = async (body: Record<string, unknown>) =>
                await runEndpoint({
                    unit: await testSealedUnit("runcloud#read-sandbox-file"),
                    input: {
                        pathParams: { sandboxId },
                        body: { path: "/tmp/monid/f.txt", ...body },
                    },
                    mode: "live",
                    resources: owned,
                });
            const content = async (body: Record<string, unknown>) =>
                atob(
                    String(
                        ((await read(body)).output as Record<string, unknown>)
                            .content,
                    ),
                );
            assertEquals(await content({}), "AAAABBBB");
            assertEquals(await content({ offset: 2, length: 3 }), "AAB");
            assertEquals(await content({ offset: 6 }), "BB");
        });
    },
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
                    body: { path: "/tmp/monid/hello.txt", content: HELLO },
                },
                mode: "live",
                resources: owned,
            });
            assertEquals(result.isProviderError, false);
            assertEquals(result.output, { next_offset: 17 });
        });
    },
});
