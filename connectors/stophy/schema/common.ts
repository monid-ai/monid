import { z } from "zod";

/** The paging cursor list endpoints return. */
export const zCursor = z.string().min(1).describe(
    "The next_cursor of the previous page, unchanged.",
);

/** The Amazon stores Stophy reads. */
export const zAmazonCountry = z.enum([
    "us",
    "br",
    "de",
    "nl",
    "se",
    "pl",
    "ae",
    "sa",
    "eg",
    "in",
]).describe("Which Amazon store (vendor default us).");
