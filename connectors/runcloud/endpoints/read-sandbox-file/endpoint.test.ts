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
/** The sandbox the 2026-12-01 chains were recorded on. */
const LATER = "sbx_352745d4b89a3dcad6c9";
const LATER_OWNED = [{
    resource: "runcloud/sandbox",
    externalId: LATER,
    data: {},
}];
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
        { pathParams: P, body: { path: "tmp/a" } },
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

Deno.test(`${ID}: every read sends a length, so offset is honoured and a chunk is at most 512 KiB`, async () => {
    const { engine, sent } = capture(200, { content: "", eof: true });
    const loaded = await engine.load(await testSealedUnit(ID));
    await loaded.run({ pathParams: P, body: { path: "/tmp/a" } });
    await loaded.run({
        pathParams: P,
        body: { path: "/tmp/a", offset: 700_000 },
    });
    assertEquals(sent.map((req) => req.body), [
        { path: "/tmp/a", length: 524_288, op: "read" },
        { path: "/tmp/a", offset: 700_000, length: 524_288, op: "read" },
    ]);
    // the live chain: 3 bytes at offset 2 of AAAABBBB are AAB, not the file
    const recorded = await fixture("sandbox-read-file-offset");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: LATER },
            body: { path: "/tmp/monid/f.txt", offset: 2, length: 3 },
        },
        mode: "replay",
        fixture: recorded,
        resources: LATER_OWNED,
    });
    assertEquals(
        atob(String((result.output as Record<string, string>).content)),
        "AAB",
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
        const { engine } = capture(200, { error: `read ${path}: ${reason}` });
        const loaded = await engine.load(await testSealedUnit(ID));
        const result = await loaded.run({
            pathParams: P,
            body: { path },
        });
        assertEquals(result.httpStatus, status, `${path}: ${reason}`);
    }
});

Deno.test(`${ID}: "not a directory" settles as a 422, not a 404`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: LATER },
            body: { path: "/tmp/monid/f.txt/x" },
        },
        mode: "replay",
        fixture: await fixture("sandbox-read-file-not-a-directory"),
        resources: LATER_OWNED,
    });
    assertEquals(result.httpStatus, 422);
    assertEquals(result.isProviderError, true);
});

Deno.test(`${ID}: a read past the end answers like a read at the end: empty, eof, the real size`, async () => {
    const recorded = await fixture("synthetic-sandbox-read-past-end");
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: "sbx_1" },
            body: { path: "/tmp/f.txt", offset: 100 },
        },
        mode: "replay",
        fixture: recorded,
        resources: OWNED,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        content: "",
        eof: true,
        next_offset: 100,
        size: 8,
    });
    // the same 502 at offset 0 is an error, passed through
    const { engine } = capture(502, {
        error: "filesystem read returned an invalid size",
    });
    const atZero = await (await engine.load(await testSealedUnit(ID))).run({
        pathParams: P,
        body: { path: "/tmp/f.txt" },
    });
    assertEquals(atZero.httpStatus, 502);
    assertEquals(atZero.isProviderError, true);
});

Deno.test(`${ID}: an empty file reads with size 0`, async () => {
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: {
            pathParams: { sandboxId: "sbx_1" },
            body: { path: "/tmp/empty" },
        },
        mode: "replay",
        fixture: await fixture("synthetic-sandbox-read-empty-file"),
        resources: OWNED,
    });
    assertEquals(result.output, {
        eof: true,
        content: "",
        next_offset: 0,
        size: 0,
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
            const read = async (path: string, offset?: number) =>
                await runEndpoint({
                    unit: await testSealedUnit(ID),
                    input: {
                        pathParams: { sandboxId },
                        body: offset === undefined
                            ? { path }
                            : { path, offset },
                    },
                    mode: "live",
                    resources: owned,
                });
            await runEndpoint({
                unit: await testSealedUnit("runcloud#run-sandbox-command"),
                input: {
                    pathParams: { sandboxId },
                    body: {
                        cmd: [
                            "sh",
                            "-c",
                            "printf AAAABBBB > /tmp/f; : > /tmp/e",
                        ],
                    },
                },
                mode: "live",
                resources: owned,
            });
            const past = await read("/tmp/f", 100);
            assertEquals(past.httpStatus, 200);
            assertEquals(past.output, {
                content: "",
                eof: true,
                next_offset: 100,
                size: 8,
            });
            const empty = (await read("/tmp/e")).output as Record<
                string,
                unknown
            >;
            assertEquals(empty.size, 0);
            assertEquals(empty.content, "");
        });
    },
});
