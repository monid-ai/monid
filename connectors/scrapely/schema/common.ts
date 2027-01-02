import { z } from "zod";

/** Shared fragments for the Scrapely endpoint schemas — the vendor mirror
 *  (scrapely.co/openapi.yaml, 2026-12-14). Only what two or more endpoints
 *  use lives here. */

/** An X handle as Scrapely accepts it everywhere a handle goes in. */
export const zHandle = z.string().min(1).describe(
    "X handle, with or without '@' (e.g. 'XDevelopers' or '@XDevelopers'), or an " +
        "x.com / twitter.com profile URL.",
);
