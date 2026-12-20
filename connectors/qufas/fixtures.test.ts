import { assert, assertAlmostEquals, assertEquals } from "@std/assert";
import { loadFixture, replayFetch, testSealedUnit } from "@shared/testing";
import { directTransport, Engine } from "@monid/connector-engine";
import type { Json } from "@shared/core";

// USD amounts from the original test runs, independent of the parsed responses.
const cases = [
    ["chat", "qwen4-max", 0.0000969],
    ["chat", "qwen3.8-flash", 0.000012221],
    ["chat", "glm-5.3", 0.00008211],
    ["chat", "deepseek-v4-pro", 0.000139536],
    ["chat", "deepseek-v4.1-flash-1017", 0.000046332],
    ["chat", "deepseek-v4.1-flash-1214", 0.000001872],
    ["image", "qwen-image-3.0", 0.0225],
    ["image", "qwen-image-3.0-pro", 0.0585],
    ["image", "qwen-image-2.1-turbo", 0.0208],
    ["video", "wan3.0-video", 0.045],
    ["video", "wan3.0-video-prime", 0.0612],
    ["video", "happywan", 0.085],
    ["video", "happywan-prime", 1.121],
] as const;
for (const [kind, model, usd] of cases) {
    Deno.test(
        "qufas: recorded " + model + " exchange and settlement",
        async () => {
            const unit = await testSealedUnit("qufas#v1/" + kind + "/" + model);
            const fixture = await loadFixture(
                "connectors/qufas/fixtures/" + kind + "-" + model + ".json",
            );
            const url = unit.doc.request.url;
            const replay = replayFetch(fixture, {
                "request.url": url,
                "request.origin": new URL(url).origin,
            });
            const post = fixture.calls[0].req.body as Record<string, Json>;
            assertEquals(post.model, model);
            const body = { ...post };
            delete body.model;
            delete body.stream_options;
            if (body.n === 1) delete body.n;
            if (body.reference_task_type === "auto") {
                delete body.reference_task_type;
            }
            let index = 0;
            const endpoint = await new Engine({
                transport: directTransport({
                    params: () => Promise.resolve({ apiKey: "placeholder" }),
                    fetch: async (input, init) => {
                        const call = fixture.calls[index++];
                        assertEquals(
                            init?.body
                                ? JSON.parse(String(init.body))
                                : undefined,
                            call.req.body,
                        );
                        const res = await replay(input, init);
                        // The recorder deliberately drops request IDs. Supply an inert one only
                        // for the chains that exercise a generation lookup. replayFetch
                        // JSON-encodes all bodies, so restore the event stream's wire format.
                        if (
                            index === 1 && kind === "chat" &&
                            fixture.calls.length > 1
                        ) {
                            res.headers.set(
                                "x-qufas-request-id",
                                "req_fixture",
                            );
                            if (typeof call.res.body === "string") {
                                res.headers.set(
                                    "content-type",
                                    "text/event-stream",
                                );
                                return new Response(call.res.body, {
                                    status: res.status,
                                    headers: res.headers,
                                });
                            }
                        }
                        return res;
                    },
                }),
            }).load(unit);
            const run = { runId: "qufas-fixture" };
            let result = await endpoint.start({ body }, run);
            if (kind === "video") {
                assert(result.kind === "RUNNING");
                assertEquals(result.state.externalRunId, "req_fixture");
                result = await endpoint.poll({ body }, result.state, run);
            }
            assert(result.kind === "COMPLETED");
            assertEquals(result.httpStatus, 200);
            assertEquals(index, fixture.calls.length);
            assertAlmostEquals(result.usage.credits.default, usd, 1e-12);
            if (kind === "chat") {
                const chat = result.output as {
                    choices: { message: { content: string } }[];
                };
                assert(
                    chat.choices[0].message.content.includes(
                        model.endsWith("1214") ? "OK" : "42",
                    ),
                );
            } else {
                assertEquals(
                    result.output,
                    fixture.calls.at(-1)!.res.body,
                );
            }
        },
    );
}
