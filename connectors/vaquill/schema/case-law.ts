import { z } from "zod";

/** Fragments the case-law endpoints share. Values mirror
 *  https://api.vaquill.ai/external/openapi.json (design D25). */

export const zCourtId = z.string().regex(/^US_[A-Z0-9_]{2,40}$/);
export const zCaseId = z.string().regex(/^USCASE_[0-9A-F]{20}$/);
export const zOpinionId = z.string().regex(/^USOP_[0-9A-F]{20}$/);
export const zJudgeId = z.string().regex(/^USJDG_[0-9A-F]{20}$/);
export const zDocketId = z.string().regex(/^USDKT_[0-9A-F]{20}$/);
export const zOralArgumentId = z.string().regex(/^USARG_[0-9A-F]{20}$/);
export const zUsState = z.enum([
    "al",
    "ak",
    "as",
    "az",
    "ar",
    "ca",
    "co",
    "ct",
    "de",
    "dc",
    "fl",
    "ga",
    "gu",
    "hi",
    "id",
    "il",
    "in",
    "ia",
    "ks",
    "ky",
    "la",
    "me",
    "md",
    "ma",
    "mi",
    "mn",
    "ms",
    "mo",
    "mt",
    "ne",
    "nv",
    "nh",
    "nj",
    "nm",
    "ny",
    "nc",
    "nd",
    "mp",
    "oh",
    "ok",
    "or",
    "pa",
    "pr",
    "ri",
    "sc",
    "sd",
    "tn",
    "tx",
    "ut",
    "vt",
    "vi",
    "va",
    "wa",
    "wv",
    "wi",
    "wy",
]);
export const zDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const zLimit = z.number().int().min(1).max(100);
export const zOffset = z.number().int().min(0).max(10000);
export const zCursor = z.string().max(300);
