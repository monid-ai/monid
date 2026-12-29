import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { OwnedResource } from "@shared/core";
import {
    loadFixture,
    loadResource,
    testBundle,
    testResourceUnit,
} from "@shared/testing";

/**
 * heygen/voice through the COMPILED resource doc, the path the host
 * drives: is the clone still alive, and tear it down. Ops replay in order
 * on one loaded resource.
 */

const FIXTURES = fromFileUrl(new URL("../../fixtures/", import.meta.url));
const CLONE = "c10e0000000000000000000000000001";
const VOICE_URL = `https://api.heygen.com/v3/models/audio/voices/${CLONE}`;
const ROW: OwnedResource = {
    resource: "heygen/voice",
    externalId: CLONE,
    data: { name: "Brand narrator (English)" },
};

/** One loaded resource answering `calls` in order. */
const voice = async (
    calls: { method: string; status: number; body: unknown }[],
) => await loadResource({
    unit: await testResourceUnit("heygen/voice"),
    mode: "replay",
    fixture: {
        name: "voice-ops",
        description: "inline answers for the voice resource's operations",
        calls: calls.map(({ method, status, body }) => ({
            req: { method, url: VOICE_URL },
            res: { status, body: body as never },
        })),
    },
});

Deno.test("heygen voice: free to hold on a monthly clock, with no reconciler", async () => {
    const doc = ((await testBundle()).resources ?? {})["heygen/voice"];
    assertEquals(doc.usage, {
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: { rent: { consumes: { credit: "default", amount: 0 } } },
    });
    assertEquals(doc.reconcileUsage, undefined);
    assertEquals(doc.request.url, "https://api.heygen.com");
});

Deno.test("heygen voice: a live clone verifies active, then releases", async () => {
    const resource = await loadResource({
        unit: await testResourceUnit("heygen/voice"),
        mode: "replay",
        fixture: await loadFixture(
            `${FIXTURES}synthetic-voice-resource-ops.json`,
        ),
    });
    assertEquals(await resource.verify(ROW), { active: true });
    assertEquals(await resource.release(ROW), { released: true });
});

Deno.test("heygen voice: deleted upstream, or refused by HeyGen, is inactive", async () => {
    const resource = await voice([
        {
            method: "GET",
            status: 404,
            body: { error: { code: "voice_not_found" } },
        },
        {
            method: "GET",
            status: 200,
            body: {
                data: { status: "FAILED", failure_reason: "INVALID_AUDIO" },
            },
        },
        // still being prepared: alive, and status may also be null
        { method: "GET", status: 200, body: { data: { status: "PENDING" } } },
        { method: "GET", status: 200, body: { data: { status: null } } },
    ]);
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "http_404",
    });
    assertEquals(await resource.verify(ROW), {
        active: false,
        inactiveReason: "voice_failed",
    });
    assertEquals(await resource.verify(ROW), { active: true });
    assertEquals(await resource.verify(ROW), { active: true });
});

Deno.test("heygen voice: a flaky read is never a verdict", async () => {
    // an inactive verdict releases the voice, so a 503 must throw instead
    const resource = await voice([
        { method: "GET", status: 503, body: {} },
        { method: "GET", status: 401, body: {} },
    ]);
    await assertRejects(() => resource.verify(ROW), Error, "HTTP 503");
    await assertRejects(() => resource.verify(ROW), Error, "HTTP 401");
});

Deno.test("heygen voice: release concludes on 200, 404 and 410, and throws otherwise", async () => {
    const resource = await voice([
        { method: "DELETE", status: 200, body: { data: { status: "ok" } } },
        { method: "DELETE", status: 404, body: {} },
        { method: "DELETE", status: 410, body: {} },
        {
            method: "DELETE",
            status: 409,
            body: { error: { code: "conflict" } },
        },
        { method: "DELETE", status: 503, body: {} },
    ]);
    for (let i = 0; i < 3; i++) {
        assertEquals(await resource.release(ROW), { released: true });
    }
    await assertRejects(() => resource.release(ROW), Error, "HTTP 409");
    await assertRejects(() => resource.release(ROW), Error, "HTTP 503");
});
