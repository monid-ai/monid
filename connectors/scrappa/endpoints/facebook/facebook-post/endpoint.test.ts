import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, RunInput } from "@shared/core";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "scrappa#facebook/post";
const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));
const INPUT: RunInput = {
    "queryParams": {
        "permalink":
            "https://www.facebook.com/NASA/posts/pfbid0PGy2czk6PXLYxzZMKVNu7gmkwD3GTkWgGsEyFB7MqjbyGvHAVMpPsGHY5kbHvseSl",
    },
};
/** Where the endpoint's main result sits in the vendor body. */
const RESULT_PATH: (string | number)[] = ["post", "text"];

const at = (body: Json, path: (string | number)[]): Json | undefined => {
    let node: Json | undefined = body;
    for (const key of path) {
        if (Array.isArray(node) && typeof key === "number") {
            node = node[key];
        } else if (
            typeof node === "object" && node !== null && !Array.isArray(node) &&
            typeof key === "string"
        ) {
            node = (node as Record<string, Json>)[key];
        } else return undefined;
    }
    return node;
};

const present = (value: Json | undefined): boolean =>
    typeof value === "string"
        ? value.length > 0
        : Array.isArray(value)
        ? value.length > 0
        : typeof value === "object" && value !== null
        ? Object.keys(value).length > 0
        : typeof value === "number" || typeof value === "boolean";

Deno.test(`${ID} happy (recorded): the vendor body relayed untouched`, async () => {
    const fixture = await loadFixture(`${FIXTURES}happy.json`);
    const result = await runEndpoint({
        unit: await testSealedUnit(ID),
        input: INPUT,
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(
        result.usage,
        { credits: { default: 1 }, evidence: { RESULT: 1 } },
    );
    // no fromResponse: the body arrives exactly as the vendor sent it
    const body = fixture.calls[0].res.body;
    assertEquals(result.output, body);
    assert(present(at(body, RESULT_PATH)), "the fixture carries the result");
});

Deno.test({
    name: `${ID} live (gated on SCRAPPA_CREDENTIALS_API_KEY)`,
    ignore: liveSkip("scrappa"),
    fn: async () => {
        const unit = await testSealedUnit(ID);
        let result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        // a briefly unavailable upstream answers a free, retryable 503
        for (
            let attempt = 0;
            attempt < 3 && result.httpStatus === 503;
            attempt++
        ) {
            await new Promise((resolve) => setTimeout(resolve, 3_000));
            result = await runEndpoint({ unit, input: INPUT, mode: "live" });
        }
        assertEquals(
            result.isProviderError,
            false,
            JSON.stringify(result.output),
        );
        assert(
            (result.usage.credits.default ?? 0) >= 1,
            "the call was charged",
        );
        assert(
            present(at(result.output, RESULT_PATH)),
            "the result is present",
        );
    },
});
