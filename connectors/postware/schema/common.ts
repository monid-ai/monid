import { z } from "zod";

/** A workspace slug as the create call returns it, e.g.
 *  ws-3f9c1b7a2d4e6f8091a2b3c4. */
export const zWorkspaceSlug = z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/)
    .describe(
        "The buyer's workspace slug, as returned by the create call.",
    );

/** A model name in the schema list, e.g. person, organization, deal. */
export const zModelName = z.string().regex(/^[a-z][a-z0-9_]{0,63}$/).describe(
    "A model name from the schema list, e.g. person, organization, deal, " +
        "invoice or ticket.",
);
