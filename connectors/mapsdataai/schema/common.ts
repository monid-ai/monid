import { z } from "zod";

/**
 * The five markets MapsData scrapes, enforced at every binding that takes a
 * `country`. `eu` is one market whose regions are countries (the EU members
 * plus Norway, Switzerland, Iceland and Liechtenstein). The vendor mirrors keep
 * it a free string; an enum compiles to JSON Schema, a pipe would not.
 */
export const zCountry = z.enum(["us", "ca", "uk", "au", "eu"]);
