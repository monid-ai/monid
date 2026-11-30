import { assert, assertEquals } from "@std/assert";
import { fromFileUrl } from "@std/path";
import {
    liveSkip,
    loadFixture,
    runEndpoint,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

Deno.test("slashy#v1/models: lists available models at zero cost", async () => {
    const unit = await testSealedUnit("slashy#v1/models");
    const fixture = await loadFixture(`${FIXTURES}synthetic-models-list.json`);
    const result = await runEndpoint({
        unit,
        input: {},
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("slashy#v1/models/{model}: retrieves echo model metadata at zero cost", async () => {
    const unit = await testSealedUnit("slashy#v1/models/{model}");
    const fixture = await loadFixture(`${FIXTURES}synthetic-model-detail.json`);
    const result = await runEndpoint({
        unit,
        input: { pathParams: { model: "echo" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 200);
    assertEquals(result.isProviderError, false);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test("slashy#v1/models/{model}: 404 preserves error body at zero cost", async () => {
    const unit = await testSealedUnit("slashy#v1/models/{model}");
    const fixture = await loadFixture(
        `${FIXTURES}synthetic-model-not-found.json`,
    );
    const result = await runEndpoint({
        unit,
        input: { pathParams: { model: "nonexistent" } },
        mode: "replay",
        fixture,
    });
    assertEquals(result.httpStatus, 404);
    assertEquals(result.isProviderError, true);
    assertEquals(result.output, fixture.calls[0].res.body);
    assertEquals(result.usage, { credits: {}, evidence: {} });
});

Deno.test({
    name: "slashy: live free model reads (gated on SLASHY_CREDENTIALS_API_KEY)",
    ignore: liveSkip("slashy"),
    fn: async () => {
        const listUnit = await testSealedUnit("slashy#v1/models");
        const listRes = await runEndpoint({
            unit: listUnit,
            input: {},
            mode: "live",
        });
        assertEquals(listRes.httpStatus, 200);
        const listBody = listRes.output as {
            object?: string;
            data?: { id?: string }[];
        };
        assertEquals(listBody.object, "list");
        assert(Array.isArray(listBody.data) && listBody.data.length > 0);

        const detailUnit = await testSealedUnit("slashy#v1/models/{model}");
        const detailRes = await runEndpoint({
            unit: detailUnit,
            input: { pathParams: { model: "echo" } },
            mode: "live",
        });
        assertEquals(detailRes.httpStatus, 200);
        const detailBody = detailRes.output as { id?: string; object?: string };
        assertEquals(detailBody.id, "echo");
        assertEquals(detailBody.object, "model");
    },
});
