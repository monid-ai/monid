import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#forms/{form_id}";
const FORM_ID = "2b9e7c1f-4d5a-4e8b-a3c6-7f0d1e2b9a58";
const MISSING = "00000000-0000-4000-8000-000000000000";

Deno.test(`${ID} happy: one form with its link and rule sets`, async () => {
    const result = await replay(
        ID,
        { pathParams: { form_id: FORM_ID } },
        "synthetic-form",
    );
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const form = result.output as Record<string, unknown>;
    assertEquals(form.id, FORM_ID);
    assertEquals(form.link, "https://rewuu.com/f/M4o34z9b");
});

Deno.test(`${ID} provider error: 404 is data at zero usage`, async () => {
    const result = await replayError(
        ID,
        { pathParams: { form_id: MISSING } },
        {
            method: "GET",
            path: `/api/rest/v1/forms/${MISSING}`,
            status: 404,
            code: "not_found",
            message: "No such form.",
        },
    );
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: a UUID passes, anything else does not`, async () => {
    await accepts(ID, { pathParams: { form_id: FORM_ID } });
    await rejects(ID, { pathParams: { form_id: "not-a-uuid" } });
    await rejects(ID, { pathParams: { form_id: FORM_ID, extra: "x" } });
    await rejects(ID, {
        pathParams: { form_id: FORM_ID },
        queryParams: { expand: true },
    });
});

Deno.test({
    name:
        `${ID} live (gated on the rewuu credentials; an absent id answers 404)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: { pathParams: { form_id: MISSING } },
            mode: "live",
        });
        assertEquals(result.httpStatus, 404);
        assertEquals(result.isProviderError, true);
        assertEquals(result.usage, FREE);
    },
});
