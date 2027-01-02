import { z } from "zod";

export const zRedditSubredditBody = z.strictObject({
    url: z.string().min(1).describe(
        "Public Reddit subreddit URL (e.g. https://www.reddit.com/r/golang/).",
    ),
});
