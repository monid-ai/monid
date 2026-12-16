import { assertEquals, assertRejects } from "@std/assert";
import { fromFileUrl } from "@std/path";
import type { RunInput } from "@shared/core";
import {
    estimateEndpoint,
    loadFixture,
    runEndpoint,
    testBundle,
    testSealedUnit,
} from "@shared/testing";

const FIXTURES = fromFileUrl(new URL("./fixtures/", import.meta.url));

/**
 * The BR LOOKUP rate table: price per call in US dollars, as listed in the
 * live catalog (https://207-246-77-68.sslip.io/.well-known/x402, read
 * 2026-12-07), plus one valid input, its wire path and one near-valid bad
 * input per endpoint. Literals on purpose: deriving them from each doc would
 * make the test a tautology. A new endpoint must state its row here.
 */
const ROWS: {
    id: string;
    price: number;
    url: string;
    valid: RunInput;
    bad: RunInput;
}[] = [
    {
        id: "br-lookup#v1/cnpj/{cnpj}",
        price: 0.002,
        url: "/v1/cnpj/00000000000191",
        valid: { "pathParams": { "cnpj": "00000000000191" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/cep/{cep}",
        price: 0.002,
        url: "/v1/cep/01001000",
        valid: { "pathParams": { "cep": "01001000" } },
        bad: { "pathParams": { "cep": "0100100" } },
    },
    {
        id: "br-lookup#v1/bcb/selic",
        price: 0.002,
        url: "/v1/bcb/selic",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/bcb/ipca",
        price: 0.002,
        url: "/v1/bcb/ipca",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/bcb/ptax",
        price: 0.002,
        url: "/v1/bcb/ptax?date=2026-11-13",
        valid: { "queryParams": { "date": "2026-11-13" } },
        bad: { "queryParams": { "date": "2026-02-30" } },
    },
    {
        id: "br-lookup#v1/feriados/{ano}",
        price: 0.002,
        url: "/v1/feriados/2026",
        valid: { "pathParams": { "ano": "2026" } },
        bad: { "pathParams": { "ano": "1969" } },
    },
    {
        id: "br-lookup#v1/ibge/municipios",
        price: 0.002,
        url: "/v1/ibge/municipios?uf=SC",
        valid: { "queryParams": { "uf": "SC" } },
        bad: { "queryParams": { "uf": "S" } },
    },
    {
        id: "br-lookup#v1/empresa/{cnpj}/check",
        price: 0.03,
        url: "/v1/empresa/00000000000191/check",
        valid: { "pathParams": { "cnpj": "00000000000191" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/br/documento/{documento}/digitos",
        price: 0.001,
        url: "/v1/br/documento/00000000000191/digitos",
        valid: { "pathParams": { "documento": "00000000000191" } },
        bad: { "pathParams": { "documento": "1234567890" } },
    },
    {
        id: "br-lookup#v1/br/dias-uteis",
        price: 0.001,
        url: "/v1/br/dias-uteis?de=2026-01-05&ate=2026-01-30",
        valid: { "queryParams": { "de": "2026-01-05", "ate": "2026-01-30" } },
        bad: { "queryParams": { "de": "2026-01-05" } },
    },
    {
        id: "br-lookup#v1/bcb/ptax/boletim",
        price: 0.003,
        url: "/v1/bcb/ptax/boletim?date=2026-11-13",
        valid: { "queryParams": { "date": "2026-11-13" } },
        bad: { "queryParams": { "date": "13/11/2026" } },
    },
    {
        id: "br-lookup#v1/ar/cambio",
        price: 0.002,
        url: "/v1/ar/cambio",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/feriados/{ano}",
        price: 0.001,
        url: "/v1/ar/feriados/2026",
        valid: { "pathParams": { "ano": "2026" } },
        bad: { "pathParams": { "ano": "2101" } },
    },
    {
        id: "br-lookup#v1/ar/indec/ipc",
        price: 0.002,
        url: "/v1/ar/indec/ipc",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/cuit/{cuit}/digitos",
        price: 0.001,
        url: "/v1/ar/cuit/30000000007/digitos",
        valid: { "pathParams": { "cuit": "30000000007" } },
        bad: { "pathParams": { "cuit": "3000000000" } },
    },
    {
        id: "br-lookup#v1/xrpl/cuenta/{address}",
        price: 0.002,
        url: "/v1/xrpl/cuenta/rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De",
        valid: {
            "pathParams": { "address": "rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De" },
        },
        bad: {
            "pathParams": { "address": "MxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De" },
        },
    },
    {
        id: "br-lookup#v1/xrpl/cuenta/{address}/lineas",
        price: 0.002,
        url: "/v1/xrpl/cuenta/rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De/lineas",
        valid: {
            "pathParams": { "address": "rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De" },
        },
        bad: { "pathParams": { "address": "rshort" } },
    },
    {
        id: "br-lookup#v1/xrpl/cuenta/{address}/senales",
        price: 0.01,
        url: "/v1/xrpl/cuenta/rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De/senales",
        valid: {
            "pathParams": { "address": "rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De" },
        },
        bad: { "pathParams": { "address": "0xabc" } },
    },
    {
        id: "br-lookup#v1/xrpl/rlusd/suministro",
        price: 0.002,
        url: "/v1/xrpl/rlusd/suministro",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/bcra/reservas",
        price: 0.002,
        url: "/v1/ar/bcra/reservas",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/bcra/uva",
        price: 0.002,
        url: "/v1/ar/bcra/uva",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/bcra/tasa",
        price: 0.002,
        url: "/v1/ar/bcra/tasa",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/provincias",
        price: 0.001,
        url: "/v1/ar/provincias",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/saude/anvisa/{registro}",
        price: 0.002,
        url: "/v1/saude/anvisa/125680259",
        valid: { "pathParams": { "registro": "125680259" } },
        bad: { "pathParams": { "registro": "" } },
    },
    {
        id: "br-lookup#v1/saude/anvisa",
        price: 0.002,
        url: "/v1/saude/anvisa?q=glibenclamida",
        valid: { "queryParams": { "q": "glibenclamida" } },
        bad: { "queryParams": { "q": "ab" } },
    },
    {
        id: "br-lookup#v1/saude/cmed/{registro}",
        price: 0.002,
        url: "/v1/saude/cmed/1558404790029",
        valid: { "pathParams": { "registro": "1558404790029" } },
        bad: { "pathParams": { "registro": "" } },
    },
    {
        id: "br-lookup#v1/saude/cnes/{cnes}",
        price: 0.002,
        url: "/v1/saude/cnes/24759",
        valid: { "pathParams": { "cnes": "24759" } },
        bad: { "pathParams": { "cnes": "12345678" } },
    },
    {
        id: "br-lookup#v1/saude/cnes",
        price: 0.002,
        url: "/v1/saude/cnes?municipio=355030",
        valid: { "queryParams": { "municipio": "355030" } },
        bad: { "queryParams": { "municipio": "35503" } },
    },
    {
        id: "br-lookup#v1/ar/inv/exportaciones",
        price: 0.002,
        url: "/v1/ar/inv/exportaciones?anio=2025",
        valid: { "queryParams": { "anio": 2025 } },
        bad: { "queryParams": { "anio": 1989 } },
    },
    {
        id: "br-lookup#v1/ar/inv/superficie",
        price: 0.002,
        url: "/v1/ar/inv/superficie?anio=2024&provincia=Mendoza",
        valid: { "queryParams": { "anio": 2024, "provincia": "Mendoza" } },
        bad: { "queryParams": { "anio": 2024 } },
    },
    {
        id: "br-lookup#v1/ar/anses/haber-minimo",
        price: 0.001,
        url: "/v1/ar/anses/haber-minimo",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/indec/canasta",
        price: 0.002,
        url: "/v1/ar/indec/canasta?region=patagonia",
        valid: { "queryParams": { "region": "patagonia" } },
        bad: { "queryParams": {} },
    },
    {
        id: "br-lookup#v1/ar/indec/salarios",
        price: 0.001,
        url: "/v1/ar/indec/salarios",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/indec/emae",
        price: 0.001,
        url: "/v1/ar/indec/emae",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/indec/ipc-region",
        price: 0.002,
        url: "/v1/ar/indec/ipc-region?region=cuyo",
        valid: { "queryParams": { "region": "cuyo" } },
        bad: { "queryParams": {} },
    },
    {
        id: "br-lookup#v1/ar/indec/turismo",
        price: 0.002,
        url: "/v1/ar/indec/turismo",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/ar/snic",
        price: 0.002,
        url: "/v1/ar/snic?anio=2024&provincia=Mendoza&delito=homicidios-dolosos",
        valid: {
            "queryParams": {
                "anio": 2024,
                "provincia": "Mendoza",
                "delito": "homicidios-dolosos",
            },
        },
        bad: { "queryParams": { "anio": 2024, "provincia": "Mendoza" } },
    },
    {
        id: "br-lookup#v1/ar/migraciones/radicaciones",
        price: 0.002,
        url: "/v1/ar/migraciones/radicaciones?anio=2024&nacionalidad=Brasil",
        valid: { "queryParams": { "anio": 2024, "nacionalidad": "Brasil" } },
        bad: { "queryParams": { "nacionalidad": "Brasil" } },
    },
    {
        id: "br-lookup#v1/ar/migraciones/movimientos",
        price: 0.002,
        url: "/v1/ar/migraciones/movimientos?anio=2024",
        valid: { "queryParams": { "anio": 2024 } },
        bad: { "queryParams": { "anio": "abc" } },
    },
    {
        id: "br-lookup#v1/ar/dolares",
        price: 0.003,
        url: "/v1/ar/dolares",
        valid: {},
        bad: { "queryParams": { "x": "1" } },
    },
    {
        id: "br-lookup#v1/br/pncp/contratacoes",
        price: 0.003,
        url: "/v1/br/pncp/contratacoes?de=2026-11-20&ate=2026-11-23&uf=SC&modalidade=6",
        valid: {
            "queryParams": {
                "de": "2026-11-20",
                "ate": "2026-11-23",
                "uf": "SC",
                "modalidade": "6",
            },
        },
        bad: { "queryParams": { "pagina": 0 } },
    },
    {
        id: "br-lookup#v1/br/tcu/certidoes/{cnpj}",
        price: 0.003,
        url: "/v1/br/tcu/certidoes/33000167000101",
        valid: { "pathParams": { "cnpj": "33000167000101" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/br/trabalho/lista-suja/{doc}",
        price: 0.003,
        url: "/v1/br/trabalho/lista-suja/00000000000191",
        valid: { "pathParams": { "doc": "00000000000191" } },
        bad: { "pathParams": { "doc": "1234567890" } },
    },
    {
        id: "br-lookup#v1/br/sancoes/{cnpj}",
        price: 0.003,
        url: "/v1/br/sancoes/00000000000191",
        valid: { "pathParams": { "cnpj": "00000000000191" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/ar/bcra/deudores/{cuit}",
        price: 0.003,
        url: "/v1/ar/bcra/deudores/30546689979",
        valid: { "pathParams": { "cuit": "30546689979" } },
        bad: { "pathParams": { "cuit": "3054668997" } },
    },
    {
        id: "br-lookup#v1/ar/repet",
        price: 0.003,
        url: "/v1/ar/repet?nombre=ABBAS%20RASHIDI",
        valid: { "queryParams": { "nombre": "ABBAS RASHIDI" } },
        bad: { "queryParams": { "nombre": "AB" } },
    },
    {
        id: "br-lookup#v1/sancoes/ofac",
        price: 0.003,
        url: "/v1/sancoes/ofac?nombre=BANCO%20NACIONAL%20DE%20CUBA",
        valid: { "queryParams": { "nombre": "BANCO NACIONAL DE CUBA" } },
        bad: { "queryParams": { "nombre": "AB" } },
    },
    {
        id: "br-lookup#v1/sancoes/onu",
        price: 0.003,
        url: "/v1/sancoes/onu?nombre=ERIC",
        valid: { "queryParams": { "nombre": "ERIC" } },
        bad: { "queryParams": { "nombre": "ER" } },
    },
    {
        id: "br-lookup#v1/empresa/{cnpj}/sancoes",
        price: 0.005,
        url: "/v1/empresa/33000167000101/sancoes",
        valid: { "pathParams": { "cnpj": "33000167000101" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/br/cvm/cia/{cnpj}",
        price: 0.003,
        url: "/v1/br/cvm/cia/08773135000100",
        valid: { "pathParams": { "cnpj": "08773135000100" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/br/ans/operadora/{doc}",
        price: 0.003,
        url: "/v1/br/ans/operadora/19541931000125",
        valid: { "pathParams": { "doc": "19541931000125" } },
        bad: { "pathParams": { "doc": "" } },
    },
    {
        id: "br-lookup#v1/br/ibama/embargos/{cnpj}",
        price: 0.003,
        url: "/v1/br/ibama/embargos/00000000000191",
        valid: { "pathParams": { "cnpj": "00000000000191" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/br/pgfn/divida-ativa/{cnpj}",
        price: 0.003,
        url: "/v1/br/pgfn/divida-ativa/33000167000101",
        valid: { "pathParams": { "cnpj": "33000167000101" } },
        bad: { "pathParams": { "cnpj": "123" } },
    },
    {
        id: "br-lookup#v1/ar/ev/cargadores",
        price: 0.003,
        url: "/v1/ar/ev/cargadores?rapido=1",
        valid: { "queryParams": { "rapido": "1" } },
        bad: { "queryParams": { "lat": 91, "lon": 0 } },
    },
    {
        id: "br-lookup#v1/br/ev/carregadores",
        price: 0.003,
        url: "/v1/br/ev/carregadores?rapido=1&estado=SP",
        valid: { "queryParams": { "rapido": "1", "estado": "SP" } },
        bad: { "queryParams": { "estado": "XX1" } },
    },
];

const ids = () => ROWS.map((r) => r.id).sort();

Deno.test("br-lookup docs: the compiled ids are exactly the rate table", async () => {
    const bundle = await testBundle();
    const compiled = Object.keys(bundle.endpoints).filter((id) =>
        id.startsWith("br-lookup#")
    ).sort();
    assertEquals(compiled.length, 55);
    assertEquals(compiled, ids());
});

Deno.test("br-lookup rate card: every endpoint is one PER_CALL line at the catalog price", async () => {
    const bundle = await testBundle();
    for (const row of ROWS) {
        const model = bundle.endpoints[row.id].usage.model;
        assertEquals(model.kind, "PER_CALL", row.id);
        assertEquals(
            (model as { consumes: unknown }).consumes,
            { credit: "default", amount: row.price },
            row.id,
        );
    }
});

Deno.test("br-lookup provenance: one shared auth fn across all 55 docs", async () => {
    const bundle = await testBundle();
    const docs = ROWS.map((r) => bundle.endpoints[r.id]);
    const key = docs[0].auth.inject.$fn.key;
    for (const doc of docs) {
        assertEquals(doc.auth.inject.$fn.key, key);
    }
});

Deno.test("br-lookup estimate: the pre-run estimate is the catalog price", async () => {
    for (const row of ROWS) {
        const usage = await estimateEndpoint(
            await testSealedUnit(row.id),
            row.valid,
        );
        assertEquals(usage.credits, { default: row.price }, row.id);
    }
});

Deno.test("br-lookup unpaid (recorded 402): data, not an exception, zero usage, and the catalog example URL on the wire", async () => {
    const recorded = await loadFixture(`${FIXTURES}unpaid-402.json`);
    for (const row of ROWS) {
        // replay matches the request URL, so rewriting it per endpoint also
        // pins the URL the compiled doc builds: path params substituted,
        // query params in the catalog's order (a space is sent as "+")
        const fixture = structuredClone(recorded);
        fixture.calls[0].req.url = `https://207-246-77-68.sslip.io${
            row.url.replaceAll("%20", "+")
        }`;
        const result = await runEndpoint({
            unit: await testSealedUnit(row.id),
            input: row.valid,
            mode: "replay",
            fixture,
        });
        assertEquals(result.httpStatus, 402, row.id);
        assertEquals(result.isProviderError, true, row.id);
        assertEquals(result.usage, { credits: {}, evidence: {} }, row.id);
        assertEquals(result.output, recorded.calls[0].res.body, row.id);
    }
});

Deno.test("br-lookup input gates: a near-valid bad input is INVALID_INPUT, its valid twin is not", async () => {
    for (const row of ROWS) {
        const unit = await testSealedUnit(row.id);
        await assertRejects(
            async () => await estimateEndpoint(unit, row.bad),
            Error,
            "INVALID_INPUT",
            `${row.id} ${JSON.stringify(row.bad)}`,
        );
        await estimateEndpoint(unit, row.valid);
    }
});
