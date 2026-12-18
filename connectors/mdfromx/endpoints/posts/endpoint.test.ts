import { assertEquals, assertObjectMatch, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const url = "https://x.com/jack/status/20";

Deno.test("mdfromx#posts reads only the linked post by default, for free", async () => {
    const fixture = await loadFixture(
        fromFileUrl(new URL("../../fixtures/post.json", import.meta.url)),
    );
    const result = await runEndpoint({
        unit: await testSealedUnit("mdfromx#posts"),
        input: { queryParams: { url } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, fixture.calls[0]!.res.body);
});

Deno.test("mdfromx#posts forwards the thread limit and preserves rate limit errors", async () => {
    const problem = { status: 429, title: "Too Many Requests" };
    const result = await runEndpoint({
        unit: await testSealedUnit("mdfromx#posts"),
        input: { queryParams: { url, thread: "2" } },
        mode: "replay",
        fixture: {
            name: "synthetic-rate-limit",
            description: "A throttled thread read.",
            calls: [{
                req: {
                    method: "GET",
                    url: "{{request.url}}?url=https%3A%2F%2Fx.com%2Fjack%2Fstatus%2F20&thread=2",
                },
                res: { status: 429, body: problem },
            }],
        },
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, problem);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("mdfromx#posts rejects malformed URLs and invalid counts before fetching", async () => {
    const unit = await testSealedUnit("mdfromx#posts");
    for (
        const queryParams of [
            { url: "not a URL", thread: "off" },
            { url, thread: "101" },
        ]
    ) {
        await assertRejects(
            () => runEndpoint({ unit, input: { queryParams }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    }
    await assertInputAccepted({
        unit,
        mode: "replay",
        input: {
            queryParams: {
                url: "https://mdfromx.com/jack/status/20",
                handle: "jack",
                id: "20",
                thread: "100",
            },
        },
    });
});

Deno.test({
    name: "mdfromx#posts live",
    ignore: liveSkip("mdfromx"),
    async fn() {
        const result = await runEndpoint({
            unit: await testSealedUnit("mdfromx#posts"),
            mode: "live",
            input: {
                queryParams: { url, handle: "other", id: "21", thread: "2" },
            },
        });
        assertEquals(result.httpStatus, 200);
        assertObjectMatch(result.output as Record<string, unknown>, { url });
    },
});
