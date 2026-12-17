import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#individual-links";
const FORM_ID = "2b9e7c1f-4d5a-4e8b-a3c6-7f0d1e2b9a58";

Deno.test(`${ID} happy: a current link keeps its notice id`, async () => {
    const result = await replay(
        ID,
        { queryParams: { form_id: FORM_ID } },
        "synthetic-individual-links",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const data = (result.output as Record<string, unknown>).data as unknown[];
    assertEquals(data.length, 1);
    assertEquals(
        (data[0] as Record<string, unknown>).id,
        "1e7b9d3c-5a2f-4c8e-b6d0-8f4a2c9e1b73",
    );
});

Deno.test(`${ID} provider error: 403 is data at zero usage`, async () => {
    const result = await replayError(ID, {}, {
        method: "GET",
        path: "/api/rest/v1/individual-links",
        status: 403,
        code: "forbidden",
        message: "This API key cannot do that (needs events:write).",
    });
    assertEquals(result.httpStatus, 403);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: any form UUID passes, a non-UUID does not`, async () => {
    await accepts(ID, {});
    await accepts(ID, { queryParams: { form_id: FORM_ID } });
    await rejects(ID, { queryParams: { form_id: "not-a-uuid" } });
    await rejects(ID, { queryParams: { limit: 1 } });
});

Deno.test({
    name: `${ID} live (gated on the rewuu credentials)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {},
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
