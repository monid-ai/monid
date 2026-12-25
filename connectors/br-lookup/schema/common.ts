import { z } from "zod";

/** A GET with no query parameters takes none. Declared so a stray parameter
 *  is INVALID_INPUT: the engine validates only the input locations a doc
 *  declares and forwards the rest. */
export const zNoQuery = z.object({}).strict();

export const zCnpj = z.string().regex(/^\d{14}$/).describe(
    "Brazilian company id (CNPJ), 14 digits, no punctuation. Example: 00000000000191.",
);

export const zCpfOrCnpj = z.string().regex(/^(\d{11}|\d{14})$/).describe(
    "Brazilian CPF (11 digits) or CNPJ (14 digits), digits only. Example: 00000000000191.",
);

export const zCep = z.string().regex(/^\d{5}-?\d{3}$/).describe(
    "Brazilian postal code (CEP), 8 digits, hyphen optional. Example: 01001000.",
);

export const zCuit = z.string().regex(/^\d{11}$/).describe(
    "Argentine CUIT or CUIL, 11 digits, no hyphens. Example: 30000000007.",
);

export const zCuitEmpresa = z.string().regex(/^(30|33|34)\d{9}$/).describe(
    "Argentine company CUIT, 11 digits, no hyphens, legal-entity prefix 30, " +
        "33 or 34 (personal CUIT/CUIL is not accepted). Example: 30546689979.",
);

export const zXrplAddress = z.string().regex(/^r[1-9A-HJ-NP-Za-km-z]{24,34}$/)
    .describe(
        "XRP Ledger classic address (starts with r). Example: rMxCKbEDwqr76QuheSUMdEGf4B9xJ8m5De.",
    );

export const zIsoDate = z.iso.date().describe(
    "Calendar date, YYYY-MM-DD. Example: 2026-11-13.",
);

export const zYearPath = z.string().regex(/^(19[7-9]\d|20\d{2}|2100)$/)
    .describe(
        "Four-digit year, 1970 to 2100. Example: 2026.",
    );

export const zYearQuery = z.number().int().min(1990).max(2100).describe(
    "Four-digit year, 1990 to 2100. Example: 2024.",
);

export const zUf = z.string().regex(/^[A-Za-z]{2}$/).describe(
    "Brazilian state (UF), two letters. Example: SC.",
);

export const zRegistro = z.string().regex(/^\d+$/).describe(
    "Registry number exactly as the official source publishes it, digits only.",
);

export const zSearchText = z.string().min(3).max(80).describe(
    "Search text, 3 to 80 characters. Example: glibenclamida.",
);

export const zCnes = z.string().regex(/^\d{1,7}$/).describe(
    "CNES health facility code, up to 7 digits. Example: 24759.",
);

export const zIbgeMunicipio = z.string().regex(/^\d{6,7}$/).describe(
    "IBGE municipality code, 6 or 7 digits. Example: 355030.",
);

export const zPlace = z.string().min(2).max(40).describe(
    "Province or place name, 2 to 40 characters. Example: Mendoza.",
);

export const zRegion = z.string().min(2).describe(
    "INDEC region: patagonia, cuyo, noreste (nea), noroeste (noa), pampeana or gba.",
);

export const zName = z.string().min(3).regex(/^\s*\S(?:\s*\S){2}/).describe(
    "Name to match, at least 3 visible characters. Matching is normalized " +
        "(case and accents ignored). Example: BANCO NACIONAL DE CUBA.",
);

export const zDocumento = z.string().min(1).describe(
    "Identity document number; non-digits are ignored.",
);

export const zModalidade = z.string().min(1).describe(
    "PNCP procurement modality: a code from 1 to 15 or a name such as " +
        "pregao, dispensa or concurso. Default 6 (pregao eletronico).",
);

export const zPagina = z.number().int().min(1).describe(
    "Result page, 1 or higher. Pages hold 10 procurements. Default 1.",
);

export const zLat = z.number().min(-90).max(90).describe(
    "Latitude (WGS84). Send together with lon.",
);

export const zLon = z.number().min(-180).max(180).describe(
    "Longitude (WGS84). Send together with lat.",
);

export const zRadio = z.number().gt(0).max(800).describe(
    "Search radius in kilometres around lat/lon, up to 800. Default 50.",
);

export const zMinKw = z.number().min(0).describe(
    "Minimum charger power in kW.",
);

export const zOperador = z.string().min(1).describe(
    "Charging network operator name to filter by.",
);

export const zConector = z.string().min(1).describe(
    "Connector type: ccs, type2, chademo or tesla.",
);

export const zRapido = z.enum(["1", "0"]).describe(
    "1 keeps only fast chargers (50 kW or more).",
);

export const zCidadeBr = z.string().min(1).max(80).describe(
    "Brazilian city (municipality) name, up to 80 characters. Example: " +
        "Florianopolis.",
);

export const zIbge7 = z.string().regex(/^\d{7}$/).describe(
    "IBGE municipality code, 7 digits. Example: 3550308.",
);

export const zCiudadAr = z.string().min(1).max(80).describe(
    "Argentine city or locality name, up to 80 characters. Example: Rosario.",
);

export const zProvinciaAr = z.string().min(1).max(80).describe(
    "Argentine province, up to 80 characters. Example: Mendoza or CABA.",
);

export const zIata = z.string().regex(/^[A-Za-z]{3}$/).describe(
    "Airport IATA code, 3 letters. Example: FLN.",
);

export const zAdultos = z.number().int().min(1).max(9).describe(
    "Adult passengers, 1 to 9. Default 1.",
);

export const zCabine = z.enum([
    "economy",
    "premium_economy",
    "business",
    "first",
])
    .describe("Cabin class. Default economy.");

export const zMoeda = z.enum(["BRL", "ARS", "USD"]).describe(
    "Preferred currency for fares: BRL, ARS or USD. Default BRL.",
);
