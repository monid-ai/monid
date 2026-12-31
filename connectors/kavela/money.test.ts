import { directTransport, Engine } from "@monid/connector-engine";
import { inspectResource, type Json, type OwnedResource } from "@shared/core";
import {
    estimateEndpoint,
    fixtureReader,
    testBundle,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";
import { assertEquals, assertRejects } from "@std/assert";

/** The money, on the real engine against a Kavela in memory that keeps its
 *  own book: whatever is lost on the way, both books say the same, and no
 *  page is left without an owner. Prices: https://docs.kavela.ai/docs/pages-api
 *  (checked 2026-12-31). */
const PRICE: Record<string, number> = {
    "publish": 0.2,
    "publish-form": 1.2,
    "publish-app": 4.49,
};
const FILES = { files: [{ path: "index.html", content: "<h1>a</h1>" }] };
type Sent = { path: string; key: string | null; body: Record<string, Json> };

function kavela() {
    const pages = new Map<string, Record<string, Json>>();
    const sent: Sent[] = [];
    let billed = 0;
    /** What happens to the next answers, one each; then all goes well. */
    const weather: ("lost" | "never sent" | "busy" | number)[] = [];
    const given = new Set<string>();
    const closed = new Set<string>(), gone_ = new Set<string>();
    const fetch = (async (url: string | URL | Request, init?: RequestInit) => {
        const path = String(url).split("/").pop()!;
        const key = new Headers(init?.headers).get("idempotency-key");
        const body = JSON.parse(String(init?.body));
        sent.push({ path, key, body });
        const now = weather.shift();
        await Promise.resolve();
        const gone = () => new TypeError("connection lost");
        if (now === "never sent") throw gone();
        if (now === "busy") {
            return Response.json({ error: { code: "in_progress" } }, {
                status: 409,
            });
        }
        if (typeof now === "number") {
            // At the door, not Kavela's word on this publish.
            return Response.json({}, { status: now });
        }
        if (path === "release") {
            const page = pages.get(String(body.publish_key));
            closed.add(String(body.publish_key));
            if (!page) return Response.json({ status: "given_up" });
            if (!given.has(String(body.publish_key))) {
                given.add(String(body.publish_key));
                billed -= page.charged_usd as number;
                gone_.add(String(body.publish_key));
            }
            return Response.json({ status: "given_up" });
        }
        const id = key ?? crypto.randomUUID();
        if (closed.has(id)) {
            return Response.json({ error: { code: "key_used" } }, {
                status: 409,
            });
        }
        if (!pages.has(id)) {
            billed += PRICE[path];
            pages.set(id, {
                site_id: crypto.randomUUID(),
                url: "https://x.kavela.app/",
                version: 1,
                paid_until: "2027-01-30T00:00:00Z",
                charged_usd: PRICE[path],
                claim_url: "https://kavela.ai/claim?page=x",
                claim_note: "Give the user claim_url to keep it.",
                ...(path === "publish-app"
                    ? {
                        next_steps: ["Add balance with /credits."],
                    }
                    : {}),
            });
        }
        if (now === "lost") throw gone();
        return Response.json(pages.get(id));
    }) as typeof globalThis.fetch;
    return {
        fetch,
        pages,
        sent,
        weather,
        given,
        /** Pages still online: what was given up is not. */
        up: () => [...pages.keys()].filter((x) => !gone_.has(x)).length,
        billed: () => Math.round(billed * 100) / 100,
    };
}

const load = async (endpoint: string, fetch: typeof globalThis.fetch) => {
    let clock = Date.parse("2026-12-30T00:00:00Z");
    return await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "k" }),
            fetch,
        }),
        resources: fixtureReader([]),
        scopeKey: "w",
        now: () => new Date(clock),
        sleep: (ms: number) => {
            clock += ms + 1;
            return Promise.resolve();
        },
    }).load(await testSealedUnit("kavela#" + endpoint));
};
const input = (endpoint: string) => ({
    body: endpoint === "publish-app" ? FILES : { html: "<h1>a</h1>" },
});

for (const endpoint of Object.keys(PRICE)) {
    for (
        const weather of [
            [],
            ["lost"],
            ["never sent"],
            ["busy"],
            ["lost", "busy", "busy"],
            [503, "lost", 500, "never sent", "busy"],
            // Lost, then turned away at the door: the page is there.
            ["lost", 401, 403, 404, 408, 413, 425, 429, 502],
            [408, 429],
            Array(12).fill("busy"),
        ] as const
    ) {
        Deno.test(`kavela#${endpoint}: ${weather.join(", ") || "fair"}: one page, one charge, one owner`, async () => {
            const k = kavela();
            k.weather.push(...weather);
            const result = await (await load(endpoint, k.fetch)).run(
                input(endpoint),
            );
            assertEquals(result.httpStatus, 200);
            assertEquals(k.pages.size, 1);
            assertEquals(result.usage.credits, { default: PRICE[endpoint] });
            assertEquals(k.billed(), PRICE[endpoint]);
            const seed = result.resources?.provisions?.[0];
            assertEquals(seed?.externalId, [...k.pages.values()][0].site_id);
            assertEquals(seed?.observedUsage?.rent, {
                credit: "default",
                amount: endpoint === "publish" ? 0.2 : 1.2,
            });
            assertEquals(k.sent.length, weather.length + 1);
            assertEquals(new Set(k.sent.map((s) => s.key)).size, 1);
            assertEquals(typeof k.sent[0].key, "string");
            for (const s of k.sent) {
                assertEquals(s.body, {
                    ...input(endpoint).body,
                    renews: true,
                } as unknown as Record<string, Json>);
            }
            const made = [...k.pages.values()][0];
            // The same words however many tries it took.
            assertEquals(result.output as unknown, {
                siteId: made.site_id,
                url: made.url,
                version: 1,
                paidUntil: made.paid_until,
                claimUrl: made.claim_url,
                claimNote: "Give the user claimUrl to keep it.",
                ...(endpoint === "publish-app"
                    ? {
                        nextSteps: ["Add balance with /credits."],
                    }
                    : {}),
            });
        });
    }
}

Deno.test("kavela#publish: two runs are two pages, each paid for", async () => {
    const k = kavela();
    const engine = await load("publish", k.fetch);
    await engine.run(input("publish"));
    await engine.run(input("publish"));
    assertEquals([k.pages.size, k.billed()], [2, 0.4]);
});

Deno.test("kavela#publish: the charge is the one Kavela says it took, else the card's", async () => {
    for (
        const [said, taken] of [
            [0.35, 0.35],
            [undefined, 0.2],
            [null, 0.2],
            [
                "4.49",
                0.2,
            ],
            [-1, 0.2],
            [0, 0.2],
        ]
    ) {
        const k = kavela();
        const other = (async (u: string, i?: RequestInit) =>
            Response.json({
                ...await (await k.fetch(u, i)).json(),
                charged_usd: said,
            })) as typeof fetch;
        const result = await (await load("publish", other)).run(
            input("publish"),
        );
        assertEquals(result.usage.credits, { default: taken } as never);
        assertEquals(result.resources?.provisions?.length, 1);
    }
});

Deno.test("kavela#publish: a yes that names no page is asked again", async () => {
    const k = kavela();
    const odd = ["<html>ok</html>", "{}", '{"site_id":null}'];
    const other = (async (u: string, i?: RequestInit) => {
        const r = await k.fetch(u, i);
        const o = odd.shift();
        return o === undefined ? r : new Response(o, { status: 200 });
    }) as typeof fetch;
    const result = await (await load("publish", other)).run(input("publish"));
    assertEquals([result.httpStatus, k.pages.size, k.billed()], [200, 1, 0.2]);
    assertEquals(result.resources?.provisions?.length, 1);
});

Deno.test("kavela#publish: a refusal at the door settles nothing, also on a first try: the host may have tried before", async () => {
    for (const status of [401, 403, 404, 408, 413, 429]) {
        const k = kavela();
        k.weather.push("lost");
        const run = { runId: "same" };
        const before = await (await load("publish", k.fetch)).start(
            input("publish"),
            run,
        );
        assertEquals(before.kind, "RUNNING");
        k.weather.push(status);
        const again = await (await load("publish", k.fetch)).start(
            input("publish"),
            run,
        );
        if (again.kind !== "RUNNING") throw new Error("settled " + status);
        const done = await (await load("publish", k.fetch)).poll(
            input("publish"),
            again.state,
            run,
        );
        assertEquals([done.kind, k.pages.size, k.billed()], [
            "COMPLETED",
            1,
            0.2,
        ]);
    }
});

Deno.test("kavela#publish: a key used for another call settles; it is nobody's page", async () => {
    const no = (() =>
        Promise.resolve(
            Response.json({ error: { code: "key_used" } }, { status: 409 }),
        )) as typeof fetch;
    const r = await (await load("publish", no)).run(input("publish"));
    assertEquals([r.httpStatus, r.usage.credits], [409, {}] as never);
});

Deno.test("kavela#publish: after a lost answer, Kavela's own word still settles it", async () => {
    for (
        const [status, code] of [[400, "bad_file"], [413, "too_large"], [
            422,
            "blocked",
        ], [409, "key_used"]] as const
    ) {
        const k = kavela();
        let n = 0;
        const other = (() => {
            if (n++ === 0) return Promise.reject(new TypeError("lost"));
            return Promise.resolve(
                Response.json({ error: { code } }, { status }),
            );
        }) as typeof fetch;
        const r = await (await load("publish", other)).run(input("publish"));
        assertEquals([r.httpStatus, n], [status, 2]);
        assertEquals([r.usage.credits, k.billed()], [{}, 0] as never);
    }
});

Deno.test("kavela#publish: a new price is taken after a lost answer too", async () => {
    const k = kavela();
    k.weather.push("lost");
    const other = (async (u: string, i?: RequestInit) =>
        Response.json({
            ...await (await k.fetch(u, i)).json(),
            charged_usd: 0.35,
        })) as typeof fetch;
    const r = await (await load("publish", other)).run(input("publish"));
    assertEquals(r.usage.credits, { default: 0.35 });
});

Deno.test("kavela#publish: polled in another process, with no run handle, it is the same publish", async () => {
    const k = kavela();
    k.weather.push("lost");
    const first = await (await load("publish", k.fetch)).start(
        input("publish"),
        { runId: "run-1" },
    );
    if (first.kind !== "RUNNING") throw new Error("not running");
    const saved = JSON.parse(JSON.stringify(first.state));
    const then = await (await load("publish", k.fetch)).poll(
        input("publish"),
        saved,
    );
    assertEquals([then.kind, k.pages.size, k.billed()], ["COMPLETED", 1, 0.2]);
    assertEquals(k.sent.map((s) => s.key), ["run-1", "run-1"]);
});

Deno.test("kavela#publish-app: never answered, it is given up: no page, no charge", async () => {
    const k = kavela();
    const deaf = (async (u: string, i?: RequestInit) => {
        const r = await k.fetch(u, i);
        if (String(u).endsWith("/release")) return r;
        throw new TypeError("connection lost");
    }) as typeof fetch;
    const engine = await load("publish-app", deaf);
    await assertRejects(() => engine.run(input("publish-app")));
    assertEquals([k.up(), k.given.size, k.billed()], [0, 1, 0]);
    const last = k.sent.at(-1)!;
    assertEquals(last.path, "release");
    assertEquals(last.body, { publish_key: k.sent[0].key });
});

Deno.test("kavela#publish: stopped while Kavela cannot be reached, the host is told to reconcile", async () => {
    const k = kavela();
    k.weather.push("lost");
    const engine = await load("publish", k.fetch);
    const first = await engine.start(input("publish"), { runId: "r" });
    if (first.kind !== "RUNNING") throw new Error("not running");
    k.weather.push("never sent");
    const cold = await engine.stop(input("publish"), first.state, {
        runId: "r",
    });
    assertEquals(cold.kind as string, "UNRESOLVED");
    const told = await engine.stop(input("publish"), first.state, {
        runId: "r",
    });
    assertEquals(told.kind as string, "STOPPED_UNSETTLED");
    assertEquals(k.billed(), 0);
});

Deno.test("kavela: prices, patience", async () => {
    for (const [endpoint, price] of Object.entries(PRICE)) {
        const unit = await testSealedUnit("kavela#" + endpoint);
        const quote = await estimateEndpoint(unit, input(endpoint) as never);
        assertEquals(quote.credits, { default: price });
        assertEquals(unit.doc.timeouts, {
            requestMs: 60_000,
            runMs: 330_000,
            pollMs: 10_000,
        });
    }
});

Deno.test("kavela: what each call sends, word for word", async () => {
    const site = "d580027c-967c-435e-a459-ceee1f31feb7";
    const mineToo: OwnedResource[] = [mine(true, false)];
    const files = FILES.files;
    for (
        const [endpoint, given, path, sent] of [
            ["update", { html: "x" }, "update", { html: "x" }],
            ["update", { files }, "update", { files }],
            ["update", { rollbackVersion: 3 }, "update", {
                rollback_version: 3,
            }],
            ["update", { offline: true }, "update", { offline: true }],
            ["get", {}, "get", {}],
            ["answers", {}, "submissions", {}],
            [
                "answers",
                { since: "2026-12-30T08:00:00Z", cursor: "50" },
                "submissions",
                {
                    since: "2026-12-30T08:00:00Z",
                    cursor: "50",
                },
            ],
        ] as const
    ) {
        const log: { url: string; body: unknown }[] = [];
        const engine = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "k" }),
                fetch: ((u: string, i?: RequestInit) => {
                    log.push({
                        url: String(u),
                        body: JSON.parse(String(i?.body)),
                    });
                    return Promise.resolve(Response.json({ site_id: site }));
                }) as typeof fetch,
            }),
            resources: fixtureReader(mineToo),
            scopeKey: "w",
        }).load(await testSealedUnit("kavela#" + endpoint));
        await engine.run({ body: { siteId: site, ...given } } as never);
        assertEquals(log, [{
            url: "https://mcp.kavela.ai/api/v3/pages/" + path,
            body: { site_id: site, ...sent },
        }]);
    }
    for (const op of ["verify", "refresh", "release"] as const) {
        const log: unknown[] = [];
        const r = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "k" }),
                fetch: ((u: string, i?: RequestInit) => {
                    log.push([
                        String(u).split("/").pop(),
                        JSON.parse(String(i?.body)),
                    ]);
                    return Promise.resolve(
                        Response.json({ site_id: site, status: "released" }),
                    );
                }) as typeof fetch,
            }),
        }).loadResource(await testResourceUnit("kavela/page"));
        await r[op](mine(false, false));
        assertEquals(log, [[op === "release" ? "release" : "get", {
            site_id: site,
        }]]);
    }
});

Deno.test("kavela#publish: an answer with no address still has its owner", async () => {
    const k = kavela();
    const other = (async (u: string, i?: RequestInit) => {
        const { url: _, ...rest } = await (await k.fetch(u, i)).json();
        return Response.json(rest);
    }) as typeof fetch;
    const result = await (await load("publish", other)).run(input("publish"));
    assertEquals(result.resources?.provisions?.length, 1);
});

Deno.test("kavela/page: the rent on the card", async () => {
    const { usage } = inspectResource(await testBundle(), "kavela/page");
    assertEquals(usage as unknown, {
        period: { unit: "MONTH", count: 1, anchor: "CREATION_TIME" },
        lines: { rent: { consumes: { credit: "default", amount: 0.2 } } },
    });
});

const SITE = "d580027c-967c-435e-a459-ceee1f31feb7";
const mine = (form: boolean, app: boolean): OwnedResource => ({
    resource: "kavela/page",
    externalId: SITE,
    data: { url: "https://a.kavela.app/", form, app },
});
const page = async (status: number, body: unknown) =>
    await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "k" }),
            fetch: (() =>
                Promise.resolve(
                    new Response(
                        typeof body === "string" ? body : JSON.stringify(body),
                        { status },
                    ),
                )) as typeof fetch,
        }),
    }).loadResource(await testResourceUnit("kavela/page"));

Deno.test("kavela/page: gone only when Kavela names why", async () => {
    for (const code of ["ended", "claimed", "expired"]) {
        const r = await page(410, { error: { code } });
        assertEquals((await r.verify(mine(false, false))).active, false);
        assertEquals(await r.release(mine(false, false)), { released: true });
        assertEquals(await r.refresh(mine(false, false)), { active: false });
    }
    const unknown = await page(404, { error: { code: "not_found" } });
    assertEquals((await unknown.verify(mine(false, false))).active, false);
    assertEquals(await unknown.release(mine(false, false)), { released: true });
});

Deno.test("kavela/page: any other answer loses nobody a page and ends nothing", async () => {
    for (
        const [status, body] of [
            [404, "404 Not Found"],
            [404, {}],
            [404, { error: { code: "route" } }],
            [410, "Gone"],
            [410, { error: { code: "maintenance" } }],
            [200, { site_id: "another", status: "live" }],
            [500, { site_id: SITE, status: "released" }],
            [401, {}],
            [403, { error: { code: "key" } }],
            [409, { error: { code: "busy" } }],
            [429, {}],
            [500, {}],
            [503, { error: { code: "try_again" } }],
            [200, "<html>"],
            [200, {}],
        ] as const
    ) {
        const r = await page(status, body);
        await assertRejects(() => r.verify(mine(false, false)));
        await assertRejects(() => r.release(mine(false, false)));
        await assertRejects(() => r.refresh(mine(false, false)));
    }
});

Deno.test("kavela/page: the rent follows Kavela's own, else the kind of page", async () => {
    const rent = async (body: Json, form: boolean, app: boolean) =>
        (await (await page(200, body)).verify(mine(form, app))).observedUsage
            ?.rent;
    const amount = (n: number) => ({ credit: "default", amount: n });
    const alive = { site_id: SITE, paid_until: "2027-01-30T00:00:00Z" };
    assertEquals(await rent(alive, false, false), amount(0.2));
    assertEquals(await rent(alive, true, false), amount(1.2));
    assertEquals(await rent(alive, false, true), amount(1.2));
    for (const odd of [0, null, "1.2", -3]) {
        assertEquals(
            await rent(
                { ...alive, rent_usd: odd, paid_until: null },
                true,
                false,
            ),
            amount(1.2),
        );
    }
    assertEquals(
        await rent(
            { ...alive, rent_usd: 1.2, status: "offline" },
            false,
            false,
        ),
        amount(1.2),
    );
});
