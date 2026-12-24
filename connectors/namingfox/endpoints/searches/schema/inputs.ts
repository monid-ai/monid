import { z } from "zod";

/** `SearchIn` of https://api.namingfox.com/v1/openapi.json. NamingFox
 *  answers 400 to an unknown field, so both objects are strict. */
export const zNamingfoxSearchBody = z.strictObject({
    description: z.string().min(10).max(600).describe(
        "What the product, company or website does, in plain words. Name " +
            "the audience and the feeling the name should give.",
    ),
    rules: z.strictObject({
        tlds: z.array(
            z.enum(["com", "io", "ai", "co", "app", "dev", "net", "org"]),
        ).min(1).max(4).describe(
            "Endings to check, up to 4. They are always checked in the " +
                "order com, io, ai, co, app, dev, net, org, and a name is " +
                "kept on the first one with no registration record. " +
                "Default: com.",
        ).optional(),
        max_words: z.number().int().min(1).max(3).describe(
            "Most words in a name. Default: 2.",
        ).optional(),
        words: z.enum(["very_easy", "easy", "common", "any"]).describe(
            "How common every word in the name must be. Default: easy.",
        ).optional(),
        min_score: z.number().min(7).max(9).describe(
            "The score level to look for, and the price of a name: 7.0 = 1 " +
                "credit, 7.5 = 2, 8.0 = 3, 8.5 = 5, 9.0 = 10. Another value " +
                "goes down to the level under it. Higher levels are rarer.",
        ).optional(),
        target: z.number().int().min(1).max(20).describe(
            "How many names you want. At most 20 at min_score 7.0, 15 at " +
                "7.5, 10 at 8.0, 5 at 8.5 and 3 at 9.0.",
        ).optional(),
    }).optional(),
});
