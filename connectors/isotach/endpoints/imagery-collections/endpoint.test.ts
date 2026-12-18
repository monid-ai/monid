import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "isotach#v1/imagery/collections";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SHARED_FIXTURES = fromFileUrl(
    new URL("../../fixtures/", import.meta.url),
);
const INPUT = {};

Deno.test(`${ID} happy: replays recorded response and settles free`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${FIXTURES}happy.json`),
    });

    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    const body = result.output as Record<string, Json>;
    assert(body !== null && typeof body === "object");
    assert("collections" in body, "expected collections in response");
});

Deno.test(`${ID} provider error: 401 auth_invalid maps detail.error and bills zero`, async () => {
    const unit = await testSealedUnit(ID);
    const result = await runEndpoint({
        unit,
        input: INPUT,
        mode: "replay",
        fixture: await loadFixture(`${SHARED_FIXTURES}unauthorized-get.json`),
    });

    assertEquals(result.httpStatus, 401);
    assertEquals(result.isProviderError, true);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.output, {
        message: "API key not recognised or revoked.",
        code: "auth_invalid",
        raw: {
            detail: {
                error: "auth_invalid",
                message: "API key not recognised or revoked.",
            },
        },
    });
});

Deno.test(`${ID} takes no input, so it declares no input schema`, async () => {
    const unit = await testSealedUnit(ID);
    assertEquals(unit.doc.input.schema.body, undefined);
    assertEquals(unit.doc.input.schema.queryParams, undefined);
    assertEquals(unit.doc.input.schema.pathParams, undefined);
});

Deno.test({
    name: `${ID} live (gated on ISOTACH_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("isotach"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        const result = await runEndpoint({
            unit,
            input: INPUT,
            mode: "live",
        });
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assertEquals(result.usage, { credits: {}, evidence: {} });
    },
});
