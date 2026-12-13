import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#me";

Deno.test(`${ID} happy: the business and the key's scopes`, async () => {
    const result = await replay(ID, {}, "synthetic-me");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, FREE);
    const output = result.output as Record<string, unknown>;
    assertEquals(
        (output.business as Record<string, unknown>).name,
        "Corner Bean Cafe",
    );
    assertEquals(output.scopes, [
        "forms:read",
        "conversations:read",
        "events:write",
    ]);
});

Deno.test(`${ID} provider error: an invalid key is data at zero usage`, async () => {
    const result = await replayError(ID, {}, {
        method: "GET",
        path: "/api/rest/v1/me",
        status: 401,
        code: "unauthorized",
        message: "The API key is not valid.",
    });
    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: no query is the only accepted input`, async () => {
    await accepts(ID, {});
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
        // shape, not account-specific values: the business behind the key
        // and its scopes are what the caller can rely on
        const output = result.output as Record<string, unknown>;
        const business = output.business as
            | Record<string, unknown>
            | undefined;
        assertEquals(
            typeof business?.id,
            "string",
            JSON.stringify(result.output),
        );
        assertEquals(
            typeof business?.name,
            "string",
            JSON.stringify(result.output),
        );
        assertEquals(
            Array.isArray(output.scopes),
            true,
            JSON.stringify(result.output),
        );
    },
});
