import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json } from "@shared/core";
import { loadFixture, runEndpoint, testSealedUnit } from "@shared/testing";

const ID = "hydrafetch#styleguide";
const fixturesDir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT = { queryParams: { domain: "example.com" } };

async function replay(name: string, input: Record<string, Json> = INPUT) {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(`${fixturesDir}${name}.json`);
    const result = await runEndpoint({ unit, input, mode: "replay", fixture });
    return { result, fixture };
}

Deno.test(`${ID} happy (live): ten credits per styleguide`, async () => {
    const { result } = await replay("live-happy");
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, {
        credits: { default: 10 },
        evidence: { RESULT: 1 },
    });
});

Deno.test(`${ID} unreadable (synthetic): data null is free`, async () => {
    const { result } = await replay("synthetic-empty", {
        queryParams: { domain: "unreadable.example" },
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage, { credits: {}, evidence: { RESULT: 0 } });
});

const NO_PAGE: Record<string, Json>[] = [{}, { maxAge: 0 }];
for (const queryParams of NO_PAGE) {
    Deno.test(`${ID}: ${JSON.stringify(queryParams)} names no page, refused before any call`, async () => {
        const unit = await testSealedUnit(ID);
        await assertRejects(
            () => runEndpoint({ unit, input: { queryParams }, mode: "replay" }),
            Error,
            "INVALID_INPUT",
        );
    });
}
