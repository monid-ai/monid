import { assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "waterberry#amazon/product";
const FIXTURE = fromFileUrl(
    new URL("../../fixtures/happy-1-credit.json", import.meta.url),
);

Deno.test(`${ID}: rejects empty body or empty asin and accepts url or asin near-twins`, async () => {
    const unit = await testSealedUnit(ID);
    const fixture = await loadFixture(FIXTURE);

    await assertRejects(
        () =>
            runEndpoint({ unit, input: { body: {} }, mode: "replay", fixture }),
        Error,
        "INVALID_INPUT",
    );
    await assertRejects(
        () =>
            runEndpoint({
                unit,
                input: { body: { asin: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { url: "https://www.amazon.com/dp/B0DS69HMN6" } },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                asin: "B0DS69HMN6",
                url: "https://www.amazon.com/dp/B0DS69HMN6",
                zip: "10001",
            },
        },
        mode: "replay",
        fixture,
    });
});
