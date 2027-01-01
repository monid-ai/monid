import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    estimateEndpoint,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

// Every test module supplies its own recorded fixture, input and response contract.
export function testLookup(
    id: string,
    moduleUrl: string,
    queryParams: Record<string, string>,
    assertShape: (output: Record<string, Json>) => void,
) {
    const input = { queryParams };
    const load = () =>
        loadFixture(fromFileUrl(new URL("./fixtures/success.json", moduleUrl)));
    function check(output: unknown) {
        assert(
            output !== null && typeof output === "object" &&
                !Array.isArray(output),
        );
        const data = output as Record<string, Json>;
        assertEquals(data.success, true);
        assert(!("credits_remaining" in data || "credits_charged" in data));
        assertShape(data);
    }
    Deno.test(
        id + " replays the recorded GET and removes account fields",
        async () => {
            const unit = await testSealedUnit(id);
            const fixture = await load();
            const result = await runEndpoint({
                unit,
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            const expected = {
                ...fixture.calls[0].res.body as Record<string, Json>,
            };
            const receipt = expected.credits_charged;
            assert(typeof receipt === "number");
            delete expected.credits_remaining;
            delete expected.credits_charged;
            assertEquals(result.output, expected);
            check(result.output);
            assertEquals(result.usage, {
                credits: { default: receipt },
                evidence: { CREDIT: receipt },
            });
            assertEquals((await estimateEndpoint(unit, input)).credits, {
                default: 1,
            });
        },
    );
    Deno.test(
        id + " rejects missing identifiers and undeclared options",
        async () => {
            const unit = await testSealedUnit(id);
            for (
                const params of [{}, {
                    ...queryParams,
                    unexpected: true,
                }] as Record<string, Json>[]
            ) {
                await assertRejects(
                    () =>
                        runEndpoint({
                            unit,
                            input: { queryParams: params },
                            mode: "replay",
                        }),
                    Error,
                    "INVALID_INPUT",
                );
            }
        },
    );
    Deno.test(
        id + " returns a provider error with no usage on a missing target",
        async () => {
            const fixture = await load();
            fixture.calls[0].res = {
                status: 404,
                body: {
                    success: false,
                    error: "Content not found.",
                    credits_charged: 0,
                },
            };
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, 404);
            assertEquals(result.isProviderError, true);
            assertEquals(result.usage, { credits: {}, evidence: {} });
            assertEquals(
                (result.output as Record<string, Json>).code,
                "not_found",
            );
        },
    );
    Deno.test({
        name: id + " live lookup",
        ignore: liveSkip("signalqub"),
        fn: async () => {
            const result = await runEndpoint({
                unit: await testSealedUnit(id),
                input,
                mode: "live",
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            check(result.output);
        },
    });
}
