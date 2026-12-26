import { defineEndpoint, UsageModelKind } from "@shared/core";
import {
    zSecTickerDossierPathParams,
    zSecTickerDossierQueryParams,
} from "./schema/inputs.ts";

/**
 * `GET /sec/ticker/{symbol}` — single-call official SEC EDGAR company
 * dossier combining normalized XBRL 3-statement financials, recent Form
 * 8-K corporate events, and recent Form 4 insider trades. Flat PER_CALL:
 * $0.0005 per successful call; non-2xx is zero-billed.
 */
export default defineEndpoint({
    meta: {
        displayName: "SEC EDGAR Ticker Dossier",
        summary: "Single-call official SEC EDGAR dossier: XBRL financials, " +
            "recent Form 8-K events and Form 4 insider trades ($0.0005/call).",
        description: "Direct official SEC EDGAR API unifying company " +
            "identity (CIK, exchange, ticker), normalized XBRL " +
            "3-statement financials (annual 10-K history and latest " +
            "quarter), recent Form 8-K corporate events with item codes, " +
            "and recent VWAP-consolidated Form 4 insider transactions into " +
            "a single response. Accepts either a US stock ticker symbol " +
            "(for example `NVDA` or `BRK-B`) or a numeric SEC CIK " +
            "(`0001045810`) in `pathParams.symbol`.",
        categories: ["equities", "government-data"],
        notes: [
            "Pass `symbol` in `pathParams`; unknown or malformed tickers " +
            "return HTTP 400 or 404 (free).",
            "Flat $0.0005 per successful call.",
        ],
    },
    request: { method: "GET", path: "/sec/ticker/{symbol}" },
    input: {
        schema: {
            pathParams: zSecTickerDossierPathParams,
            queryParams: zSecTickerDossierQueryParams,
        },
    },
    usage: {
        model: {
            kind: UsageModelKind.PER_CALL,
            consumes: { credit: "default", amount: 0.0005 },
            label: "SEC ticker dossier",
            description: "one SEC EDGAR ticker dossier",
        },
    },
});
