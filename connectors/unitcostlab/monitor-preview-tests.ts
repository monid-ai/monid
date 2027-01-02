import { assert, assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

export function testMonitor(
    slug: string,
    price: number,
    invalidFields: Record<string, Json>,
) {
    const id = "unitcostlab#v1/monitors/" + slug;
    const load = async () => {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(fromFileUrl(
            new URL(
                "./fixtures/synthetic-" + slug + ".json",
                import.meta.url,
            ),
        ));
        const call = fixture.calls[0];
        const request = call.req.body as Record<string, Json>;
        const receipt = call.res.body as Record<string, Json>;
        const input = {
            body: { authorized_deidentified: true, input: request.input },
        };
        return { unit, fixture, request, receipt, input };
    };

    Deno.test(
        id +
            " estimates and settles the same one-call price while hiding the balance",
        async () => {
            const { unit, fixture, receipt, input } = await load();
            const usage = {
                credits: { default: price },
                evidence: { CALL: 1 },
            };
            assertEquals(await estimateEndpoint(unit, input), usage);
            const result = await runEndpoint({
                unit,
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.httpStatus, 200);
            assertEquals(result.isProviderError, false);
            assertEquals(result.usage, usage);
            const output = result.output as Record<string, Json>;
            assertEquals(output.product, slug);
            assertEquals(output.result, receipt.result);
            assert(!("credits_remaining" in output));
            assert(!("credits_charged" in output));
        },
    );

    Deno.test(
        id +
            " sends only the bound product and snapshot with one authenticated POST",
        async () => {
            const { unit, input, request, receipt } = await load();
            let calls = 0;
            const engine = new Engine({
                transport: directTransport({
                    params: () =>
                        Promise.resolve({ apiKey: "offline-example" }),
                    fetch: (url, init) => {
                        calls++;
                        const options = init as RequestInit;
                        const headers = new Headers(options.headers);
                        assertEquals(
                            String(url),
                            "https://api.unitcostlab.com/v1/monitors/preview",
                        );
                        assertEquals(options.method, "POST");
                        assertEquals(
                            headers.get("Authorization"),
                            "Bearer offline-example",
                        );
                        assertEquals(
                            headers.get("Idempotency-Key"),
                            "monid:sample%2Frun",
                        );
                        assertEquals(JSON.parse(String(options.body)), {
                            product: slug,
                            input: request.input,
                        });
                        return Promise.resolve(Response.json(receipt));
                    },
                }),
            });
            const loaded = await engine.load(unit);
            const result = await loaded.start(input, { runId: "sample/run" });
            assertEquals(result.kind, "COMPLETED");
            assertEquals(calls, 1);
        },
    );

    Deno.test(
        id +
            " requires explicit authorization and a valid snapshot before any I/O",
        async () => {
            const { unit, request, input } = await load();
            const snapshot = request.input as Record<string, Json>;
            for (
                const body of [
                    { input: snapshot },
                    { ...input.body, authorized_deidentified: false },
                    { ...input.body, product: "override" },
                    { ...input.body, callback_url: "https://example.org" },
                    { ...input.body, input: {} },
                    { ...input.body, input: { ...snapshot, ...invalidFields } },
                    { ...input.body, input: { ...snapshot, samples: [] } },
                    {
                        ...input.body,
                        input: { ...snapshot, raw_content: "unexpected" },
                    },
                ]
            ) {
                await assertRejects(
                    () =>
                        runEndpoint({ unit, input: { body }, mode: "replay" }),
                    Error,
                    "INVALID_INPUT",
                );
            }
        },
    );

    Deno.test(
        id + " validation, auth, exhausted credit and duplicate key are free",
        async () => {
            const { unit, fixture, input } = await load();
            for (
                const [status, error] of [
                    [400, "VALIDATION_ERROR"],
                    [401, "INVALID_API_KEY"],
                    [402, "INSUFFICIENT_CREDITS"],
                    [409, "DUPLICATE_IDEMPOTENCY_KEY"],
                ] as const
            ) {
                const raw = { error, charged: false };
                fixture.calls[0].res = {
                    status,
                    body: { ...raw, credits_remaining: 1 },
                };
                const result = await runEndpoint({
                    unit,
                    input,
                    mode: "replay",
                    fixture,
                });
                assertEquals(result.httpStatus, status);
                assertEquals(result.isProviderError, true);
                assertEquals(result.usage, { credits: {}, evidence: {} });
                assertEquals(result.output, {
                    message: error,
                    error_code: error,
                    raw,
                });
            }
        },
    );

    Deno.test(
        id + " a receipt supersedes the estimate and flags a discrepancy",
        async () => {
            const { unit, fixture, input, receipt } = await load();
            receipt.credits_charged = 1;
            const result = await runEndpoint({
                unit,
                input,
                mode: "replay",
                fixture,
            });
            assertEquals(result.usage, {
                credits: { default: 0.01 },
                evidence: { CALL: 1 },
                mismatch: { derived: { default: price } },
            });
        },
    );
}
