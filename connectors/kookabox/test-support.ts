import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource, RunInput } from "@shared/core";
import {
    type Fixture,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/** Shared by the KookaBox replay tests: one box, and the workspace's row. */
const fixtures = fromFileUrl(new URL("./fixtures/", import.meta.url));
export const ID = "a1b2c3d4e5f6";
export const PROGRAM = "prg_a60e3c4446aa";
export const OWNED: OwnedResource = {
    resource: "kookabox/box",
    externalId: ID,
    data: { created_at: 1798472393 },
};
export const pathParams = { box_id: ID };
export const FREE = { credits: {}, evidence: {} };

export const run = async (
    endpoint: string,
    input: RunInput,
    fixture?: string | Fixture,
    resources: OwnedResource[] = [OWNED],
) => await runEndpoint({
    unit: await testSealedUnit("kookabox#" + endpoint),
    input,
    mode: "replay",
    ...(fixture === undefined ? {} : {
        fixture: typeof fixture === "string" ? await load(fixture) : fixture,
    }),
    resources,
});

export const load = (name: string) => loadFixture(`${fixtures}${name}.json`);

export const answer = (
    method: string,
    path: string,
    status: number,
    body: Json,
    sent?: Json,
): Fixture => ({
    name: "inline",
    calls: [{
        req: {
            method,
            url: "{{request.origin}}/v1" + path,
            ...(sent === undefined ? {} : { body: sent }),
        },
        res: { status, body },
    }],
} as Fixture);

/** KookaBox refuses: its own words come through, and nothing is billed. */
export const assertProviderError = async (
    endpoint: string,
    input: RunInput,
    method: string,
    path: string,
) => {
    const error = { code: "conflict", message: "Not now." };
    const result = await run(
        endpoint,
        input,
        answer(method, path, 409, { error }),
    );
    assertEquals(result.httpStatus, 409);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
    assertEquals(result.output, {
        error: "conflict",
        message: "Not now.",
        raw: { error },
    });
};

/** A box of another workspace is a 404, and nothing is sent. */
export const assertGated = async (endpoint: string, input: RunInput) => {
    const result = await run(endpoint, input, undefined, []);
    assertEquals(result.httpStatus, 404);
    assertEquals(result.usage, FREE);
};

/** Refused before the wire. */
export const assertInvalid = async (endpoint: string, input: RunInput) => {
    await assertRejects(() => run(endpoint, input), Error, "INVALID_INPUT");
};

/** Against the real API, for a box that isn't there. Spends nothing. */
export const liveMissingBox = (endpoint: string, input: RunInput) => {
    const box_id = "000000000000";
    Deno.test({
        name: `kookabox#${endpoint} live: a box that isn't there`,
        ignore: liveSkip("kookabox"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit("kookabox#" + endpoint),
                input: {
                    ...input,
                    pathParams: { ...input.pathParams, box_id },
                },
                mode: "live",
                resources: [{ ...OWNED, externalId: box_id }],
            });
            assertEquals(result.httpStatus, 404);
            assertEquals(result.isProviderError, true);
            const { error, message } = result.output as Record<string, Json>;
            assert(typeof error === "string" && typeof message === "string");
        },
    });
};
