import { assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "waterberry#google-maps/places";
const FIXTURE = fromFileUrl(
    new URL("../../fixtures/happy-1-credit.json", import.meta.url),
);

Deno.test(`${ID}: rejects empty body or empty query and accepts place_id or url near-twins`, async () => {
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
                input: { body: { query: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { place_id: "ChIJd8BlQ2BZwokRAFUEcm_qrcA" } },
        mode: "replay",
        fixture,
    });
    await assertInputAccepted({
        unit,
        input: {
            body: {
                query: "coffee Austin",
                url: "https://www.google.com/maps/search/coffee+Austin",
            },
        },
        mode: "replay",
        fixture,
    });
});
