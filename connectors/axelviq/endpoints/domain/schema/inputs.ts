import { z } from "zod";

// API.market defaults to example.com. Require an explicit target at binding.
export const zDomainQuery = z.object({
    domain: z.string().min(1).max(253).regex(
        /^[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}-]{0,61}[\p{L}\p{N}\p{M}])?(?:\.[\p{L}\p{N}](?:[\p{L}\p{N}\p{M}-]{0,61}[\p{L}\p{N}\p{M}])?)+$/u,
        "Expected a bare domain such as example.com",
    ).describe("Domain name without a protocol, port or path.").optional(),
}).strict();
