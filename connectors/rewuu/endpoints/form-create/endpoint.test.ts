import { assertEquals } from "@std/assert";
import { liveSkip } from "@shared/testing";
import { runEndpoint, testSealedUnit } from "@shared/testing";
import { accepts, FREE, rejects, replay, replayError } from "../../testing.ts";

const ID = "rewuu#forms/create";

Deno.test(`${ID} happy: 201 is success and the link comes back`, async () => {
    const result = await replay(
        ID,
        {
            body: {
                name: "Cafe visits",
                purpose: "How guests found their visit",
            },
        },
        "synthetic-form-created",
    );
    assertEquals(result.httpStatus, 201);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, FREE);
    assertEquals(
        (result.output as Record<string, unknown>).link,
        "https://rewuu.com/f/M4o34z9b",
    );
});

Deno.test(`${ID} provider error: 400 is data at zero usage`, async () => {
    const result = await replayError(
        ID,
        {
            body: {
                name: "Cafe visits",
                purpose: "How guests found their visit",
            },
        },
        {
            method: "POST",
            path: "/api/rest/v1/forms",
            status: 400,
            code: "invalid_request",
            message: "name must be 1 to 60 characters.",
        },
    );
    assertEquals(result.httpStatus, 400);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, FREE);
});

Deno.test(`${ID} schema gate: the published bounds pass, one past them does not`, async () => {
    await accepts(ID, { body: { name: "x", purpose: "y" } });
    await accepts(ID, {
        body: { name: "x".repeat(60), purpose: "y".repeat(200) },
    });
    await accepts(ID, {
        body: {
            name: "Cafe visits",
            purpose: "How guests found their visit",
            opening_question_language: "es",
            tone: "warm",
            response_limit: 1,
            customer_disclosure: {
                offer_name: true,
                name_format: "first_last",
                custom_fields: [{ label: "x".repeat(30) }],
            },
        },
    });
    await rejects(ID, { body: { name: "", purpose: "y" } });
    await rejects(ID, { body: { name: "x".repeat(61), purpose: "y" } });
    await rejects(ID, { body: { name: "x", purpose: "" } });
    await rejects(ID, { body: { name: "x", purpose: "y".repeat(201) } });
    await rejects(ID, {
        body: { name: "x", purpose: "y", response_limit: 0 },
    });
    await rejects(ID, {
        body: {
            name: "x",
            purpose: "y",
            customer_disclosure: { custom_fields: [{ label: "x".repeat(31) }] },
        },
    });
    await rejects(ID, {
        body: { name: "x", purpose: "y", responseLimit: 10 },
    });
});

Deno.test({
    name: `${ID} live (gated on the rewuu credentials; creates one test form)`,
    ignore: liveSkip("rewuu"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(ID),
            input: {
                body: {
                    name: "Connector test",
                    purpose: "Check that the connector can make a form",
                },
            },
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.httpStatus, 201);
        assertEquals(result.usage, FREE);
    },
});
