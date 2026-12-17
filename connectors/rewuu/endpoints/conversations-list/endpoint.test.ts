import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#conversations";
const FORM_ID = "2b9e7c1f-4d5a-4e8b-a3c6-7f0d1e2b9a58";

Deno.test(`${ID} happy: a page keeps its cursor and both conversations`, async () => {
    const result = await replay(
        ID,
        { queryParams: { limit: 2 } },
        "synthetic-conversations-page",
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
        path: "/api/rest/v1/conversations?limit=1",
        status: 429,
        code: "rate_limited",
        message: "Too many requests. Try again shortly.",
    });
    assertEquals(result.httpStatus, 429);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: the page bounds and ISO time pass, near misses do not`, async () => {
    await accepts(ID, { queryParams: { limit: 1 } });
    await accepts(ID, { queryParams: { limit: 50 } });
    await accepts(ID, {
        queryParams: { form_id: FORM_ID, since: "2026-12-01T00:00:00Z" },
    });
    await rejects(ID, { queryParams: { limit: 0 } });
    await rejects(ID, { queryParams: { limit: 51 } });
    await rejects(ID, { queryParams: { since: "yesterday" } });
    await rejects(ID, { queryParams: { since: "2026-12-01" } });
    await rejects(ID, { queryParams: { form_id: "not-a-uuid" } });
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
        assertEquals(
            Array.isArray((result.output as Record<string, unknown>).data),
            true,
        );
    },
});
