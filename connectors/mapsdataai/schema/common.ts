import { z } from "zod";

/**
 * The four markets MapsData scrapes, enforced at every binding that takes a
 * `country`. The vendor mirrors keep it a free string; an enum compiles to
 * JSON Schema, a pipe would not.
 */
export const zCountry = z.enum(["us", "ca", "uk", "au"]);
