import { z } from "zod";

/** `GET /bluesky/profile` query parameters (mirror of the vendor OpenAPI, read 2026-12-09). */
export const zBlueskyProfileQueryParams = z.object({
    actor: z.string().min(1).max(253).describe("Handle or DID."),
}).strict();
