import { directTransport, Engine } from "@monid/connector-engine";
import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { Json, OwnedResource } from "@shared/core";
import {
    fixtureReader,
    loadFixture,
    loadResource,
    runEndpoint,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";

/** The whole Kavela connector, replayed: what each call sends, returns and
 *  costs, who may touch a page, and the page's rent. */
const dir = fromFileUrl(new URL("./fixtures/", import.meta.url));
const SITE = "d580027c-967c-435e-a459-ceee1f31feb7";
const LINK = "https://q4-report-sej6.kavela.app/";
const UNTIL = "2027-01-30T09:46:56Z";
const CLAIM = "https://kavela.ai/claim?page=x";
const HTML = "<!doctype html><title>Q4 report</title><h1>Q4 report</h1>";
const MINE: OwnedResource[] = [{
    resource: "kavela/page",
    externalId: SITE,
    data: { url: LINK, form: false, app: false },
}];
const run = async (
    endpoint: string,
    body: Json | undefined,
    fixture?: string,
    resources: OwnedResource[] = MINE,
) => await runEndpoint({
    unit: await testSealedUnit("kavela#" + endpoint),
    input: body === undefined ? {} : { body },
    mode: "replay",
    resources,
    ...(fixture
        ? { fixture: await loadFixture(dir + "synthetic-" + fixture + ".json") }
        : {}),
});
const page = (version: number) => ({
    siteId: SITE,
    url: LINK,
    version,
    status: "live",
    paidUntil: UNTIL,
});

const first = async (
    name: string,
    body: Json,
    price: number,
    form: boolean,
    rent = price,
    app = false,
) => {
    const result = await run(name, body, name, []);
    assertEquals(result.httpStatus, 200);
    assertEquals(result.usage.credits, { default: price });
    assertEquals(result.output, {
        siteId: SITE,
        url: LINK,
        version: 1,
        paidUntil: UNTIL,
        claimUrl: CLAIM,
        claimNote: "Give the user claimUrl.",
    });
    const seed = result.resources?.provisions?.[0];
    assertEquals(seed?.externalId, SITE);
    assertEquals(seed?.data, { url: LINK, form, app });
    assertEquals(seed?.observedUsage, {
        rent: { credit: "default", amount: rent },
    });
};
Deno.test("kavela#publish: the first month is charged and the page is the buyer's", () =>
    first("publish", { html: HTML, slug: "q4-report" }, 0.2, false));
Deno.test("kavela#publish-form: the same, at its own price", () =>
    first("publish-form", { html: HTML }, 1.2, true));

Deno.test("kavela#publish-app: 4.49 to publish, and rent of 1.20 from then on", () =>
    first(
        "publish-app",
        {
            files: [{ path: "index.html", content: HTML }, {
                path: "kapp.json",
                content: "{}",
            }],
            slug: "q4-report",
        },
        4.49,
        false,
        1.2,
        true,
    ));

Deno.test("kavela#publish: a refused page is free and nothing is owned", async () => {
    const result = await run(
        "publish",
        { html: "<input type=password>" },
        "refused",
        [],
    );
    assertEquals(result.httpStatus, 422);
    assertEquals(result.usage, { credits: {}, evidence: {} });
    assertEquals(result.resources?.provisions?.length ?? 0, 0);
});

Deno.test("kavela#update: each kind of change, free", async () => {
    const change = async (body: Json, fixture: string, version: number) => {
        const result = await run("update", body, fixture);
        assertEquals(result.output, page(version));
        assertEquals(result.usage.credits, {});
    };
    await change({ siteId: SITE, rollbackVersion: 1 }, "update", 3);
    await change({ siteId: SITE, html: HTML }, "update-html", 2);
    const files = [{ path: "index.html", content: HTML }];
    await change({ siteId: SITE, files }, "update-files", 4);
    const off = await run(
        "update",
        { siteId: SITE, offline: true },
        "update-offline",
    );
    assertEquals((off.output as Record<string, Json>).status, "offline");
});

Deno.test("kavela: a page of someone else's is a 404 that never reaches Kavela", async () => {
    for (const endpoint of ["update", "get", "answers", "release"]) {
        const body: Json = endpoint === "update"
            ? { siteId: SITE, html: HTML }
            : { siteId: SITE };
        const result = await run(endpoint, body, undefined, []);
        assertEquals(result.httpStatus, 404);
        assertEquals(result.usage.credits, {});
    }
});

Deno.test("kavela#get and kavela#answers: free, in the buyer's own names", async () => {
    assertEquals((await run("get", { siteId: SITE }, "get")).output, {
        ...page(1),
        form: false,
        app: false,
        claimUrl: CLAIM,
        domain: "shop.example.com",
        usage: { loads_today: 12 },
        balanceUsd: 4.5,
        spentTodayUsd: 0.5,
        dailyLimitUsd: 5,
    });
    const ended = await run("get", { siteId: SITE }, "get-ended");
    assertEquals(ended.httpStatus, 410);
    const result = await run("answers", {
        siteId: SITE,
        since: "2026-12-30T08:00:00Z",
        cursor: "50",
    }, "answers");
    assertEquals(result.output, {
        answers: [{
            id: "4e436998-d006-4db2-8ad3-9812fe3f7f07",
            created_at: "2026-12-30T09:09:29.877Z",
            data: { email: "ana@example.com" },
        }],
        total: 51,
        nextCursor: null,
    });
    assertEquals(result.usage.credits, {});
});

Deno.test("kavela#list: only what this workspace owns, without asking Kavela", async () => {
    assertEquals((await run("list", undefined)).output, [
        { siteId: SITE, url: LINK, form: false, app: false },
    ]);
    assertEquals((await run("list", undefined, undefined, [])).output, []);
});

Deno.test("kavela#release: stops the rent, and the page stays up until the month ends", async () => {
    const result = await run("release", { siteId: SITE });
    assertEquals(result.httpStatus, 202);
    assertEquals(
        (result.output as Record<string, Json>).status,
        "release_requested",
    );
    assertEquals(result.resources?.releases?.length, 1);
});

const resource = async (fixture: string) =>
    await loadResource({
        unit: await testResourceUnit("kavela/page"),
        mode: "replay",
        fixture: await loadFixture(dir + "synthetic-" + fixture + ".json"),
    });

Deno.test("kavela/page: a form page reports its own rent, then refreshes and is released", async () => {
    const r = await resource("resource-life");
    assertEquals(await r.verify(MINE[0]), {
        active: true,
        periodEndIso: UNTIL,
        observedUsage: { rent: { credit: "default", amount: 1.2 } },
    });
    assertEquals(await r.refresh(MINE[0]), {
        active: true,
        patch: { url: LINK, form: false, app: false },
    });
    assertEquals(await r.release(MINE[0]), { released: true });
});

Deno.test("kavela/page: gone is gone, and releasing it again is fine", async () => {
    const r = await resource("resource-ended");
    assertEquals(await r.verify(MINE[0]), {
        active: false,
        inactiveReason: "ended",
    });
    assertEquals((await r.refresh(MINE[0])).active, false);
    assertEquals(await r.release(MINE[0]), { released: true });
});

Deno.test("kavela/page: when Kavela is down nobody loses a page", async () => {
    const r = await resource("resource-down");
    await assertRejects(() => r.verify(MINE[0]));
    await assertRejects(() => r.refresh(MINE[0]));
    await assertRejects(() => r.release(MINE[0]));
});

Deno.test("kavela/page: a full app pays the rent of one with data, and a claimed page stops paying", async () => {
    const app = await (await resource("app-life")).verify(MINE[0]);
    assertEquals(app.observedUsage, {
        rent: { credit: "default", amount: 1.2 },
    });
    assertEquals(
        (await (await resource("get-claimed")).verify(MINE[0])).active,
        false,
    );
});

Deno.test("kavela: a site by link goes out under Kavela's name for it, on every call that takes one", async () => {
    const filesUrl = "https://files.example.com/site.zip";
    for (const name of ["publish", "publish-form", "publish-app", "update"]) {
        const sent: Record<string, unknown>[] = [];
        const engine = new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "k" }),
                fetch: ((_u: string, i?: RequestInit) => {
                    sent.push(JSON.parse(String(i?.body)));
                    return Promise.resolve(Response.json({
                        error: { code: "bad_link", message: "No." },
                    }, { status: 400 }));
                }) as typeof fetch,
            }),
            resources: fixtureReader([{
                resource: "kavela/page",
                externalId: "d580027c-967c-435e-a459-ceee1f31feb7",
                data: { url: "https://x.kavela.app/", form: false, app: true },
            }]),
            scopeKey: "w",
        });
        const unit = await engine.load(await testSealedUnit("kavela#" + name));
        const r = await unit.run({
            body: name === "update"
                ? { siteId: "d580027c-967c-435e-a459-ceee1f31feb7", filesUrl }
                : { filesUrl },
        });
        assertEquals([r.httpStatus, r.usage.credits], [400, {}] as never);
        assertEquals(sent[0].files_url, filesUrl);
        assertEquals("filesUrl" in sent[0], false);
        assertEquals(sent[0].renews, name === "update" ? undefined : true);
    }
});
