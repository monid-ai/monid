import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/**
 * Checks every endpoint suite of the scrappa connector repeats: the
 * provider-error replay, the schema gate and the live usage shape. Each
 * endpoint states only what is its own: which field to break and how.
 */

const HERE = fromFileUrl(new URL("./", import.meta.url));
const INPUTS = JSON.parse(
    await Deno.readTextFile(`${HERE}test-inputs.json`),
) as Record<string, RunInput>;

/** The endpoint's valid input from test-inputs.json. */
export const baseInput = (id: string): RunInput => {
    const input = INPUTS[id.split("#")[1]];
    assert(input !== undefined, `${id}: no input in test-inputs.json`);
    return input;
};

type Where = "queryParams" | "pathParams" | "body";

/** `base` with `patch` laid over one of its parameter groups. */
const withPatch = (
    base: RunInput,
    patch: Record<string, Json>,
    where: Where,
): RunInput => ({
    ...base,
    [where]: { ...((base[where] ?? {}) as Record<string, Json>), ...patch },
});

/**
 * Provider error: Scrappa's 401 (recorded live with an invalid key) is data,
 * the run completes, and nothing is billed. The recorded answer is laid over
 * the endpoint's own recorded request, so the replay matches its wire url.
 */
export async function assertProviderError(
    id: string,
    fixturesDir: string,
): Promise<void> {
    const fixture = await loadFixture(`${fixturesDir}happy.json`);
    const recorded = await loadFixture(`${HERE}fixtures/unauthorized.json`);
    fixture.calls[0].res = recorded.calls[0].res;
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: baseInput(id),
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(
        (result.output as Record<string, Json>).code,
        "UNAUTHORIZED",
    );
}

/**
 * Schema gate: the valid input with `bad` laid over it is refused with
 * INVALID_INPUT, and the near-twin with `twin` laid over it clears
 * validation and estimates (no fixture: the estimate is pure).
 */
export async function assertSchemaGate(
    id: string,
    bad: Record<string, Json>,
    twin: Record<string, Json>,
    where: Where = "queryParams",
): Promise<void> {
    const unit = await testSealedUnit(id);
    const base = baseInput(id);
    const badInput = withPatch(base, bad, where);
    await assertRejects(
        async () => await estimateEndpoint(unit, badInput),
        Error,
        "INVALID_INPUT",
        JSON.stringify(badInput),
    );
    const estimate = await estimateEndpoint(
        unit,
        withPatch(base, twin, where),
    );
    assert(
        Object.keys(estimate.credits).length > 0,
        `${id}: the near-twin must clear validation and estimate`,
    );
}

/** Whole `input`s refused or accepted, for the endpoints whose gate is an
 *  at-least-one-of rule rather than one field. */
export async function assertInputGate(
    id: string,
    refused: RunInput[],
    accepted: RunInput[],
): Promise<void> {
    const unit = await testSealedUnit(id);
    for (const input of refused) {
        await assertRejects(
            async () => await estimateEndpoint(unit, input),
            Error,
            "INVALID_INPUT",
            JSON.stringify(input),
        );
    }
    for (const input of accepted) {
        const estimate = await estimateEndpoint(unit, input);
        assert(
            Object.keys(estimate.credits).length > 0,
            `${id}: ${JSON.stringify(input)} must clear validation`,
        );
    }
}

/** Live usage is a shape, not an amount: the vendor's meter decides the
 *  credits, and the recorded test pins the card. */
export function assertUsageShape(
    usage: {
        credits: Record<string, number>;
        evidence: Record<string, number>;
    },
): void {
    for (const amount of Object.values(usage.credits)) {
        assert(Number.isFinite(amount) && amount >= 0, "credits are counts");
    }
    assert(
        Object.keys(usage.evidence).length > 0,
        "the run states what it counted",
    );
}
