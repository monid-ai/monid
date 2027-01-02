import { assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "waterberry#instagram/profile";
const FIXTURE = fromFileUrl(
    new URL("../../fixtures/happy-1-credit.json", import.meta.url),
);

Deno.test(`${ID}: rejects empty body or empty username and accepts url or username near-twins`, async () => {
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
                input: { body: { username: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { url: "https://www.instagram.com/natgeo/" } },
        mode: "replay",
        fixture,
    });
});
