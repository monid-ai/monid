// Entirely synthetic transport tests: not recordings of LRS responses.
import { assert, assertEquals } from "@std/assert";
import type { RunInput } from "@shared/core";
import { directTransport, Engine } from "@monid/connector-engine";
import { estimateEndpoint, testSealedUnit } from "@shared/testing";
const CASES: {
    id: string;
    path: string;
    micro: number;
    body: NonNullable<RunInput["body"]>;
}[] = [
    {
        "id": "lrs-interactive#v1/search/web",
        "path": "/v1/search/web",
        "micro": 10000,
        "body": {
            "query": "public web standards",
            "limit": 10,
        },
    },
    {
        "id": "lrs-interactive#v1/domain/dns",
        "path": "/v1/domain/dns",
        "micro": 3000,
        "body": {
            "domain": "example.com",
        },
    },
    {
        "id": "lrs-interactive#v1/domain/rdap",
        "path": "/v1/domain/rdap",
        "micro": 4000,
        "body": {
            "domain": "example.com",
        },
    },
    {
        "id": "lrs-interactive#v1/domain/technology",
        "path": "/v1/domain/technology",
        "micro": 4000,
        "body": {
            "domain": "example.com",
        },
    },
    {
        "id": "lrs-interactive#v1/domain/company-site",
        "path": "/v1/domain/company-site",
        "micro": 5000,
        "body": {
            "domain": "example.com",
        },
    },
    {
        "id": "lrs-interactive#v1/domain/report",
        "path": "/v1/domain/report",
        "micro": 9000,
        "body": {
            "domain": "example.com",
        },
    },
    {
        "id": "lrs-interactive#v1/domain/site-change",
        "path": "/v1/domain/site-change",
        "micro": 3000,
        "body": {
            "domain": "example.com",
        },
    },
    {
        "id": "lrs-interactive#v1/company/filings",
        "path": "/v1/company/filings",
        "micro": 6000,
        "body": {
            "cik": "320193",
            "limit": 10,
        },
    },
    {
        "id": "lrs-interactive#v1/url/verify",
        "path": "/v1/url/verify",
        "micro": 2000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/url/metadata",
        "path": "/v1/url/metadata",
        "micro": 2000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/url/batch",
        "path": "/v1/url/batch",
        "micro": 5000,
        "body": {
            "urls": [
                "https://example.com/",
            ],
        },
    },
    {
        "id": "lrs-interactive#v1/web/extract",
        "path": "/v1/web/extract",
        "micro": 2000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/web/structured",
        "path": "/v1/web/structured",
        "micro": 3000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/web/links",
        "path": "/v1/web/links",
        "micro": 1000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/web/batch",
        "path": "/v1/web/batch",
        "micro": 5000,
        "body": {
            "urls": [
                "https://example.com/",
            ],
        },
    },
    {
        "id": "lrs-interactive#v1/crypto/price",
        "path": "/v1/crypto/price",
        "micro": 3000,
        "body": {
            "token_address": "0x4200000000000000000000000000000000000006",
        },
    },
    {
        "id": "lrs-interactive#v1/crypto/risk",
        "path": "/v1/crypto/risk",
        "micro": 10000,
        "body": {
            "token_address": "0x4200000000000000000000000000000000000006",
        },
    },
    {
        "id": "lrs-interactive#v1/crypto/holders",
        "path": "/v1/crypto/holders",
        "micro": 5000,
        "body": {
            "token_address": "0x4200000000000000000000000000000000000006",
        },
    },
    {
        "id": "lrs-interactive#v1/crypto/liquidity",
        "path": "/v1/crypto/liquidity",
        "micro": 5000,
        "body": {
            "token_address": "0x4200000000000000000000000000000000000006",
        },
    },
    {
        "id": "lrs-interactive#v1/document/markdown",
        "path": "/v1/document/markdown",
        "micro": 3000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/document/tables",
        "path": "/v1/document/tables",
        "micro": 8000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/document/text",
        "path": "/v1/document/text",
        "micro": 5000,
        "body": {
            "url": "https://example.com/",
        },
    },
    {
        "id": "lrs-interactive#v1/crypto/report",
        "path": "/v1/crypto/report",
        "micro": 10000,
        "body": {
            "token_address": "0x4200000000000000000000000000000000000006",
        },
    },
    {
        "id": "lrs-interactive#v1/crypto/portfolio",
        "path": "/v1/crypto/portfolio",
        "micro": 5000,
        "body": {
            "wallet_address": "0x000000000000000000000000000000000000dEaD",
        },
    },
];

for (const item of CASES) {
    Deno.test(item.id + " synthetic request and settlement", async () => {
        const unit = await testSealedUnit(item.id);
        const estimate = await estimateEndpoint(unit, { body: item.body });
        assertEquals(estimate.credits, { default: item.micro / 1_000_000 });
        const requests: {
            url: string;
            headers: Headers;
            body: unknown;
            method?: string;
        }[] = [];
        const loaded = await new Engine({
            transport: directTransport({
                params: () => Promise.resolve({ apiKey: "synthetic-test-key" }),
                fetch: (url, init) => {
                    requests.push({
                        url: String(url),
                        headers: new Headers(init?.headers),
                        body: JSON.parse(String(init?.body)),
                        method: init?.method,
                    });
                    return Promise.resolve(Response.json(
                        { synthetic: true },
                        {
                            status: 200,
                            headers: {
                                "X-LRS-Charged-MicroUSD": String(item.micro),
                                "X-LRS-Result-Replayed": "false",
                            },
                        },
                    ));
                },
            }),
        }).load(unit);
        const result = await loaded.run({ body: item.body });
        assertEquals(requests.length, 1);
        const req = requests[0];
        assertEquals(req.url, "https://direct.lrsinteractive.co" + item.path);
        assertEquals(req.method, "POST");
        assertEquals(
            req.headers.get("authorization"),
            "Bearer synthetic-test-key",
        );
        assertEquals(req.headers.get("X-LRS-Max-MicroUSD"), String(item.micro));
        assert(
            /^[A-Za-z0-9_-]{16,100}$/.test(
                req.headers.get("Idempotency-Key") ?? "",
            ),
        );
        assertEquals(req.body, item.body);
        assertEquals(result.httpStatus, 200);
        assertEquals(result.output, { synthetic: true });
        assertEquals(result.usage.credits, { default: item.micro / 1_000_000 });
    });
    Deno.test(
        item.id + " synthetic unauthorized error bills zero",
        async () => {
            const unit = await testSealedUnit(item.id);
            const loaded = await new Engine({
                transport: directTransport({
                    params: () =>
                        Promise.resolve({ apiKey: "synthetic-invalid-key" }),
                    fetch: () =>
                        Promise.resolve(
                            Response.json({ synthetic: true }, { status: 401 }),
                        ),
                }),
            }).load(unit);
            const result = await loaded.run({ body: item.body });
            assertEquals(result.isProviderError, true);
            assertEquals(result.usage, { credits: {}, evidence: {} });
        },
    );
}
