import { directTransport, Engine } from "@monid/connector-engine";
import type { Json, OwnedResource } from "@shared/core";
import {
    fixtureReader,
    testResourceUnit,
    testSealedUnit,
} from "@shared/testing";
import { assertEquals, assertRejects } from "@std/assert";

/** What a page buys (balance, traffic, a domain) and what it is told to do,
 *  on the real engine against a Kavela in memory that keeps its own book. */
const SITE = "d580027c-967c-435e-a459-ceee1f31feb7";
const DOMAIN = "0b0c7a52-3c1b-4a43-9b0e-0a4c5a1b2c3d";
const AGENT = "3f1d9a86-52f7-4c0e-8a55-7d2f6f0b9c11";
const MINE: OwnedResource[] = [{
    resource: "kavela/page",
    externalId: SITE,
    data: { url: "https://x.kavela.app/", form: false, app: true },
}, {
    resource: "kavela/domain",
    externalId: DOMAIN,
    data: { hostname: "shop.example.com", siteId: SITE },
}, {
    resource: "kavela/whatsapp",
    externalId: AGENT,
    data: { siteId: SITE },
}];
const CALLS = {
    credits: { body: { siteId: SITE, usd: 7 }, price: 7 },
    traffic: { body: { siteId: SITE, packs: 2 }, price: 3 },
    domain: { body: { siteId: SITE, hostname: "shop.example.com" }, price: 5 },
    whatsapp: { body: { siteId: SITE }, price: 15 },
} as const;
type Sent = { path: string; key: string | null; body: Record<string, Json> };

function kavela() {
    const done = new Map<string, Record<string, Json>>();
    const closed = new Set<string>();
    const sent: Sent[] = [];
    let billed = 0;
    const weather: ("lost" | "never sent" | "busy" | number)[] = [];
    const fetch = (async (url: string | URL | Request, init?: RequestInit) => {
        const path = String(url).split("/").pop()!;
        const key = new Headers(init?.headers).get("idempotency-key");
        const body = JSON.parse(String(init?.body));
        sent.push({ path, key, body });
        const now = weather.shift();
        await Promise.resolve();
        if (now === "never sent") throw new TypeError("connection lost");
        if (now === "busy") {
            return Response.json({ error: { code: "in_progress" } }, {
                status: 409,
            });
        }
        if (typeof now === "number") return Response.json({}, { status: now });
        if (path === "release") {
            const was = done.get(body.publish_key);
            if (was && !closed.has(body.publish_key)) {
                billed -= was.charged_usd as number;
            }
            closed.add(body.publish_key);
            return Response.json({ status: "given_up" });
        }
        const id = key ?? crypto.randomUUID();
        if (closed.has(id)) {
            return Response.json({ error: { code: "key_used" } }, {
                status: 409,
            });
        }
        if (!done.has(id)) {
            const charged = path === "credits"
                ? body.usd
                : path === "traffic"
                ? body.packs * 1.5
                : path === "whatsapp"
                ? 15
                : 5;
            billed += charged;
            done.set(id, {
                charged_usd: charged,
                ...(path === "whatsapp"
                    ? {
                        whatsapp_id: AGENT,
                        answers: body.answers,
                        ai_balance_usd: 1,
                        paid_until: "2027-01-31T00:00:00Z",
                    }
                    : {}),
                ...(path === "domain"
                    ? {
                        domain_id: DOMAIN,
                        hostname: body.hostname,
                        status: "checking",
                        records: [],
                        paid_until: "2027-01-31T00:00:00Z",
                    }
                    : {
                        site_id: body.site_id,
                        added_usd: body.usd ?? null,
                        balance_usd: body.usd ?? null,
                        requests_added: (body.packs ?? 0) * 100_000,
                        extra_requests_left: (body.packs ?? 0) * 100_000,
                    }),
            });
        }
        if (now === "lost") throw new TypeError("connection lost");
        return Response.json(done.get(id));
    }) as typeof globalThis.fetch;
    return { fetch, sent, weather, done, billed: () => billed };
}
const load = async (
    endpoint: string,
    fetch: typeof globalThis.fetch,
    owned = MINE,
) => {
    let clock = Date.parse("2026-12-31T00:00:00Z");
    return await new Engine({
        transport: directTransport({
            params: () => Promise.resolve({ apiKey: "k" }),
            fetch,
        }),
        resources: fixtureReader(owned),
        scopeKey: "w",
        now: () => new Date(clock),
        sleep: (ms: number) => {
            clock += ms + 1;
            return Promise.resolve();
        },
    }).load(await testSealedUnit("kavela#" + endpoint));
};

for (const [name, { body, price }] of Object.entries(CALLS)) {
    for (
        const weather of [
            [],
            ["lost"],
            ["never sent"],
            ["busy", "busy"],
            ["lost", 401, 403, 404, 408, 429, 502],
            [503, "lost", 500, "never sent", "busy"],
        ] as const
    ) {
        Deno.test(`kavela#${name}: ${weather.join(", ") || "fair"}: paid once, had once`, async () => {
            const k = kavela();
            k.weather.push(...weather);
            const r = await (await load(name, k.fetch)).run({ body });
            assertEquals(r.httpStatus, 200);
            assertEquals([k.done.size, k.billed()], [1, price]);
            assertEquals(r.usage.credits, { default: price });
            assertEquals(new Set(k.sent.map((s) => s.key)).size, 1);
            assertEquals(
                r.resources?.provisions?.length ?? 0,
                name === "domain" || name === "whatsapp" ? 1 : 0,
            );
        });
    }
    Deno.test(`kavela#${name}: stopped unanswered, it is given up on both books`, async () => {
        const k = kavela();
        k.weather.push("lost");
        const engine = await load(name, k.fetch);
        const first = await engine.start({ body }, { runId: "r" });
        if (first.kind !== "RUNNING") throw new Error("not running");
        assertEquals(k.billed(), price);
        await engine.stop({ body }, first.state, { runId: "r" });
        assertEquals(k.billed(), 0);
        // One still on its way buys nothing.
        const late = await (await load(name, k.fetch)).start({ body }, {
            runId: "r",
        });
        assertEquals([late.kind, k.billed()], ["COMPLETED", 0]);
        assertEquals(k.sent.at(-1)!.key, k.sent[0].key);
    });
    Deno.test(`kavela#${name}: a page of someone else's is never asked about`, async () => {
        const k = kavela();
        const r = await (await load(name, k.fetch, [])).run({ body });
        assertEquals([r.httpStatus, k.sent.length, k.billed()], [404, 0, 0]);
    });
}

Deno.test("kavela#domain: the records come first, free, and nothing is rented", async () => {
    const records = [{ type: "TXT", name: "_kavela.a.com", value: "kavela=1" }];
    const no = (() =>
        Promise.resolve(Response.json({
            error: { code: "add_records", message: "Add these.", records },
        }, { status: 409 }))) as typeof fetch;
    const r = await (await load("domain", no)).run({
        body: CALLS.domain.body,
    });
    assertEquals([r.httpStatus, r.usage.credits], [409, {}] as never);
    assertEquals(r.resources?.provisions?.length ?? 0, 0);
    assertEquals(
        (r.output as { error: { records: unknown } }).error.records,
        records,
    );
});

Deno.test("kavela#manage: any action, free, as it was asked", async () => {
    const sent: unknown[] = [];
    const say = ((_u: string, i?: RequestInit) => {
        sent.push(JSON.parse(String(i?.body)));
        return Promise.resolve(Response.json({
            site_id: SITE,
            action: "balance.set",
            result: { daily_limit_usd: 9 },
            charged_usd: 0,
        }));
    }) as typeof fetch;
    const r = await (await load("manage", say)).run({
        body: { siteId: SITE, action: "balance.set", input: { daily_usd: 9 } },
    });
    assertEquals(r.output as unknown, {
        siteId: SITE,
        action: "balance.set",
        result: { daily_limit_usd: 9 },
    });
    assertEquals(sent, [{
        site_id: SITE,
        action: "balance.set",
        input: { daily_usd: 9 },
    }]);
    assertEquals(r.usage.credits, {});
    const k = kavela();
    const theirs = await (await load("manage", k.fetch, [])).run({
        body: { siteId: SITE, action: "data.tables" },
    });
    assertEquals([theirs.httpStatus, k.sent.length], [404, 0]);
});

Deno.test("kavela#domain-release: only the owner's, and only an answer", async () => {
    const k = kavela();
    const mine = await (await load("domain-release", k.fetch)).run({
        body: { domainId: DOMAIN },
    });
    assertEquals([mine.httpStatus, k.sent.length], [202, 0]);
    const theirs = await (await load("domain-release", k.fetch, [])).run({
        body: { domainId: DOMAIN },
    });
    assertEquals(theirs.httpStatus, 404);
});

Deno.test("kavela/domain: alive, let go, gone, and never lost when Kavela is down", async () => {
    const unit = await testResourceUnit("kavela/domain");
    const at = async (status: number, body: Json) =>
        await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "k" }),
                fetch: (() =>
                    Promise.resolve(
                        Response.json(body, { status }),
                    )) as typeof fetch,
            }),
            resources: fixtureReader(MINE),
            scopeKey: "w",
        }).loadResource(unit);
    const up = {
        domain_id: DOMAIN,
        hostname: "shop.example.com",
        status: "live",
        paid_until: "2027-01-31T00:00:00Z",
    };
    assertEquals(await (await at(200, up)).verify(MINE[1]), {
        active: true,
        periodEndIso: "2027-01-31T00:00:00Z",
    });
    assertEquals(await (await at(200, up)).refresh(MINE[1]), {
        active: true,
        patch: { hostname: "shop.example.com", siteId: SITE },
    });
    assertEquals(
        await (await at(200, { domain_id: DOMAIN, status: "released" }))
            .release(MINE[1]),
        { released: true },
    );
    const ended = { error: { code: "ended" } };
    assertEquals((await (await at(410, ended)).verify(MINE[1])).active, false);
    assertEquals(await (await at(410, ended)).release(MINE[1]), {
        released: true,
    });
    for (const status of [404, 500, 503]) {
        const down = await at(status, {});
        await assertRejects(() => down.verify(MINE[1]));
        await assertRejects(() => down.release(MINE[1]));
    }
});

Deno.test("kavela#whatsapp: not connected yet, the owner's link comes back, free", async () => {
    const url = "https://kavela.ai/link-whatsapp?page=x";
    const no = (() =>
        Promise.resolve(Response.json({
            error: { code: "connect_first", message: "Send the link.", url },
        }, { status: 409 }))) as typeof fetch;
    const r = await (await load("whatsapp", no)).run({
        body: { siteId: SITE },
    });
    assertEquals([r.httpStatus, r.usage.credits], [409, {}] as never);
    assertEquals(r.resources?.provisions?.length ?? 0, 0);
    assertEquals((r.output as { error: { url: string } }).error.url, url);
});

Deno.test("kavela/whatsapp: alive, let go, gone, and never lost when Kavela is down", async () => {
    const unit = await testResourceUnit("kavela/whatsapp");
    const at = async (status: number, body: Json) =>
        await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "k" }),
                fetch: (() =>
                    Promise.resolve(
                        Response.json(body, { status }),
                    )) as typeof fetch,
            }),
            resources: fixtureReader(MINE),
            scopeKey: "w",
        }).loadResource(unit);
    const up = { whatsapp_id: AGENT, paid_until: "2027-01-31T00:00:00Z" };
    assertEquals(await (await at(200, up)).verify(MINE[2]), {
        active: true,
        periodEndIso: "2027-01-31T00:00:00Z",
    });
    const ended = { error: { code: "ended" } };
    assertEquals((await (await at(410, ended)).verify(MINE[2])).active, false);
    assertEquals(
        await (await at(200, { whatsapp_id: AGENT, status: "released" }))
            .release(MINE[2]),
        { released: true },
    );
    const down = await at(503, {});
    await assertRejects(() => down.verify(MINE[2]));
    const mine = await (await load("whatsapp-release", fetch)).run({
        body: { whatsappId: AGENT },
    });
    assertEquals(mine.httpStatus, 202);
});
