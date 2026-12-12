import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#forms";

Deno.test(`${ID} happy: a page keeps its cursor and both forms`, async () => {
    const result = await replay(
        ID,
        { queryParams: { limit: 2 } },
        "synthetic-forms-page",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const page = result.output as Record<string, unknown>;
    assertEquals((page.data as unknown[]).length, 2);
    assertEquals(page.next_cursor, "cursor-synthetic-2");
});

Deno.test(`${ID} provider error: 429 is data at zero usage`, async () => {
    const result = await replayError(ID, { queryParams: { limit: 1 } }, {
        method: "GET",
        path: "/api/rest/v1/forms?limit=1",
        status: 429,
        code: "rate_limited",
        message: "Too many requests. Try again shortly.",
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: 1 and 100 pass, 0 and 101 do not`, async () => {
    await accepts(ID, { queryParams: { limit: 1 } });
    await accepts(ID, { queryParams: { limit: 100 } });
    await accepts(ID, { queryParams: { cursor: "x".repeat(512) } });
    await rejects(ID, { queryParams: { limit: 0 } });
    await rejects(ID, { queryParams: { limit: 101 } });
    await rejects(ID, { queryParams: { cursor: "x".repeat(513) } });
    await rejects(ID, { queryParams: { page: 2 } });
});

Deno.test({
    name: `${ID} live (gated on the rewuu credentials)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { queryParams: { limit: 1 } },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, FREE);
        const page = result.output as Record<string, unknown>;
        assertEquals(Array.isArray(page.data), true);
    },
});
