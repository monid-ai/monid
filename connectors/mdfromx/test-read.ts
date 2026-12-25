import { assertEquals, assertObjectMatch, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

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
            const name = status === 200
                ? "synthetic-read"
                : "synthetic-rate-limit";
            const fixture = await loadFixture(
                fromFileUrl(
                    new URL(`./fixtures/${name}.json`, import.meta.url),
                ),
            );
            const call = fixture.calls[0]!;
            call.req.url = call.req.url.replace("{{wire}}", wire);
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, status);
            assertEquals(result.isProviderError, status !== 200);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(result.output, call.res.body);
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
