import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

/** Metix's shared chains (fixture strategy v2): `{{request.url}}` binds to
 *  the endpoint under test, so one chain serves every endpoint. */
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** Run one endpoint against a shared chain. `recorded` is the body Metix
 *  answered with, for comparing the whole output against; `answer` replaces
 *  it, for a case that differs from the chain by its body alone. */
export async function replay(
    id: string,
    body: Json,
    fixtureName: string,
    answer?: Json,
) {
    const fixture = await loadFixture(`${FIXTURES}${fixtureName}.json`);
    if (answer !== undefined) fixture.calls[0].res.body = answer;
    const result = await runEndpoint({
        unit: await testSealedUnit(id),
        input: { body },
        mode: "replay",
        fixture,
    });
    return { result, recorded: fixture.calls[0].res.body };
}

/** The schema gate: each rejected body fails before the wire, and each
 *  passing near-twin reaches it. */
export async function assertGate(
    id: string,
    fixtureName: string,
    bodies: { rejected: Json[]; passing: Json[] },
) {
    for (const body of bodies.rejected) {
        await assertRejects(
            () => replay(id, body, fixtureName),
            Error,
            "INVALID_INPUT",
            JSON.stringify(body).slice(0, 120),
        );
    }
    for (const body of bodies.passing) {
        const { result } = await replay(id, body, fixtureName);
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(body).slice(0, 120),
        );
    }
}

/** The answer to any problem with the operator's own Metix account. */
export const PROVIDER_UNAVAILABLE = {
    code: "provider_unavailable",
    message: "Service temporarily unavailable. Retry later.",
};
