import { assertEquals, assertObjectMatch, assertRejects } from "@std/assert";
import type { RunInput } from "@shared/core";
import { liveSkip, runEndpoint, testSealedUnit } from "@shared/testing";

export function testRead(
    path: string,
    input: RunInput,
    invalid: RunInput,
    wire: string,
    sample: Record<string, string>,
) {
    const id = `mdfromx#${path}`;
    for (const status of [200, 429]) {
        Deno.test(`${id} replays HTTP ${status} without charging`, async () => {
            const body = status === 200
                ? sample
                : { status, code: "rate_limited", retry_after: 30 };
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture: {
                    name: `synthetic-${status}`,
                    description: `One ${id} response`,
                    calls: [{
                        req: {
                            method: "GET",
                            url: `{{request.origin}}/api/v1/${wire}`,
                        },
                        res: { status, body },
                    }],
                },
            });
            assertEquals(result.httpStatus, status);
            assertEquals(result.isProviderError, status !== 200);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(result.output, body);
        });
    }
    Deno.test(`${id} rejects invalid input before fetching`, async () => {
        const unit = await testSealedUnit(id);
        await assertRejects(
            () => runEndpoint({ unit, input: invalid, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    });
    Deno.test({
        name: `${id} live`,
        ignore: liveSkip("mdfromx"),
        async fn() {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            assertEquals(result.httpStatus, 200);
            assertObjectMatch(result.output as Record<string, unknown>, sample);
        },
    });
}
