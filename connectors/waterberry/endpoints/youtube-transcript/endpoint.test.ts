import { assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    assertInputAccepted,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const ID = "waterberry#youtube/transcript";
const FIXTURE = fromFileUrl(
    new URL("../../fixtures/happy-1-credit.json", import.meta.url),
);

Deno.test(`${ID}: rejects empty body or empty video_id and accepts url or video_id near-twins`, async () => {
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
                input: { body: { video_id: "" } },
                mode: "replay",
                fixture,
            }),
        Error,
        "INVALID_INPUT",
    );
    await assertInputAccepted({
        unit,
        input: { body: { url: "https://youtu.be/dQw4w9WgXcQ" } },
        mode: "replay",
        fixture,
    });
});
