import { assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    assertInputAccepted,
    type Fixture,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

/** Shared plumbing for the ten endpoint suites. The happy replays load a
 *  provider fixture; the error replays build one inline, because every row
 *  answers the same Rewuu error shape and ten near-identical files would
 *  only restate it (the litescrape D6 layout). */

export const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/** Every doc is BYOK/FREE: no credits, no evidence, success or error. */
export const FREE = { credits: {}, evidence: {} };

/** Replay one happy call against a provider fixture. */
export async function replay(id: string, input: RunInput, fixture: string) {
    return await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}${fixture}.json`),
    });
}

/** Replay one provider error. `path` is the compiled path after the
 *  origin, query string included when the run sends one. */
export async function replayError(
    id: string,
    input: RunInput,
    opts: {
        method: string;
        path: string;
        status?: number;
        code?: string;
        message?: string;
    },
) {
    const fixture: Fixture = {
        name: `${id} synthetic error`,
        description:
            "A synthetic Rewuu error in the API's one error shape; no live call.",
        calls: [{
            req: { method: opts.method, url: `{{request.origin}}${opts.path}` },
            res: {
                status: opts.status ?? 400,
                body: {
                    error: {
                        code: opts.code ?? "invalid_request",
                        message: opts.message ?? "The request is not valid.",
                    },
                },
            },
        }],
    };
    return await runEndpoint({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
        fixture,
    });
}

/** The schema gate's passing half: validation must not answer INVALID_INPUT. */
export async function accepts(id: string, input: RunInput): Promise<void> {
    await assertInputAccepted({
        unit: await testSealedUnit(id),
        input,
        mode: "replay",
    });
}

/** The schema gate's rejecting half. */
export async function rejects(id: string, input: RunInput): Promise<void> {
    await assertRejects(
        () =>
            testSealedUnit(id).then((unit) =>
                runEndpoint({ unit, input, mode: "replay" })
            ),
        Error,
        "INVALID_INPUT",
        JSON.stringify(input),
    );
}
