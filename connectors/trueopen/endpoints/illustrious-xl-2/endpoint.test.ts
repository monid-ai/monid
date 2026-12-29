import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";
import { illustrationBody } from "./schema/inputs.ts";

const id = "trueopen#v1/images/illustrious-xl-2";
const input = {
    body: {
        prompt: "A blue teapot on a wooden table, anime illustration",
        width: 576,
        height: 1024,
        steps: 20,
    },
};
for (
    const [name, status] of [["success", 200], ["busy", 429], [
        "missing-image",
        502,
    ]] as const
) {
    Deno.test(id + " replay " + name, async () => {
        const unit = await testSealedUnit(id);
        const fixture = await loadFixture(
            fromFileUrl(
                new URL(
                    "../../fixtures/synthetic-" + name + ".json",
                    import.meta.url,
                ),
            ),
        );
        const result = await runEndpoint({
            unit,
            input,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, status);
        assertEquals(result.isProviderError, status !== 200);
        assertEquals(
            result.usage.credits,
            status === 200 ? { default: 0.0025 } : {},
        );
        if (status === 200) {
            assertEquals(result.output, fixture.calls[0].res.body);
        }
    });
}
Deno.test(id + " bounds and single-image pricing", () => {
    assert(illustrationBody.safeParse(input.body).success);
    for (
        const patch of [
            { prompt: " " },
            { steps: 29 },
            { width: 577 },
            { height: 1088 },
            { width: 192 },
            { model: "other" },
            { n: 2 },
        ]
    ) {
        assert(
            !illustrationBody.safeParse({ ...input.body, ...patch }).success,
        );
    }
});
Deno.test({
    name: id + " live",
    ignore: liveSkip("trueopen"),
    fn: async () => {
        const result = await runEndpoint({
            unit: await testSealedUnit(id),
            input,
            mode: "live",
        });
        assertEquals(result.httpStatus, 200);
        assertEquals(result.usage.credits, { default: 0.0025 });
    },
});
