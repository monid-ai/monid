import { assert, assertEquals, assertRejects } from "@std/assert";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";

/**
 * Shared helpers for the getyoutubetranscript endpoint suites. Test-only:
 * nothing here is part of a def, so nothing here reaches the bundle.
 */

/** Every doc bills one credit per 2xx and nothing for a non-2xx. */
export const FLAT_BILL = { credits: { default: 1 }, evidence: { CALL: 1 } };
export const FREE = { credits: {}, evidence: {} };

/** A vendor error replays as data: provider error, zero usage, body as-is. */
export async function assertErrorIsFreeData(
    id: string,
    input: RunInput,
    fixturePath: string,
    expectedCode: string,
): Promise<void> {
    const fixture = await loadFixture(fixturePath);
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture,
    });
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals((result.output as Record<string, Json>).code, expectedCode);
}

/** Every `bad` input fails INVALID_INPUT; every `good` one passes the gate
 *  and holds one credit. */
export async function assertSchemaGate(
    id: string,
    bad: RunInput[],
    good: RunInput[],
): Promise<void> {
    const unit = await testSealedUnit(id);
    for (const input of bad) {
        await assertRejects(
            async () => await estimateEndpoint(unit, input),
            Error,
            "INVALID_INPUT",
            `${id} must reject ${JSON.stringify(input)}`,
        );
    }
    for (const input of good) {
        assertEquals(
            await estimateEndpoint(unit, input),
            FLAT_BILL,
            `${id} must accept ${JSON.stringify(input)}`,
        );
    }
}

/** Run one input against a stub transport and return what reached the wire:
 *  the URL and the two auth headers. */
export async function captureWire(
    id: string,
    input: RunInput,
): Promise<{ url: URL; apiKey: string | null; authorization: string | null }> {
    const seen: {
        url: URL;
        apiKey: string | null;
        authorization: string | null;
    }[] = [];
    const engine = new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "test-key" }),
            fetch: (target, init) => {
                const headers = new Headers(init?.headers);
                seen.push({
                    url: new URL(String(target)),
                    apiKey: headers.get("x-api-key"),
                    authorization: headers.get("authorization"),
                });
                return Promise.resolve(
                    new Response(
                        JSON.stringify({ success: true, data: { ok: 1 } }),
                        {
                            status: 200,
                            headers: { "content-type": "application/json" },
                        },
                    ),
                );
            },
        }),
    });
    const loaded = await engine.load(await testSealedUnit(id));
    await loaded.run(input);
    assertEquals(seen.length, 1, `${id}: exactly one request`);
    return seen[0];
}

/** A gated live run: one 2xx, one credit, the unwrapped data object. */
export async function assertLiveRun(
    id: string,
    input: RunInput,
): Promise<Record<string, Json>> {
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "live",
    });
    assertEquals(result.isProviderError, false, JSON.stringify(result.output));
    assertEquals(result.usage, FLAT_BILL);
    const output = result.output as Record<string, Json>;
    assert(
        typeof output === "object" && output !== null &&
            !Array.isArray(output),
        "the output is the unwrapped data object",
    );
    return output;
}
