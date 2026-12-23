import { z } from "zod";

const ECOSYSTEMS = [
    "npm",
    "pypi",
    "crates",
    "go",
    "maven",
    "nuget",
    "gem",
    "packagist",
] as const;

/** `GET /v1/packages/{ecosystem}/{name}` path params. */
export const zSincePackagePathParams = z.object({
    ecosystem: z.enum(ECOSYSTEMS).describe("The package's registry."),
    name: z.string().min(1).max(214).describe(
        "The package's name. A scoped npm name, a Go module path or a " +
            "Maven group:artifact is the whole name. Example: dotenv, " +
            "@babel/core, django.",
    ),
}).strict();
