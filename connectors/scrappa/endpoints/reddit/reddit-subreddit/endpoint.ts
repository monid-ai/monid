import { defineEndpoint } from "@shared/core";
import { zRedditSubredditQueryParams } from "./schema/inputs.ts";

/** GET /reddit/subreddit — Reddit Subreddit Info. */
export default defineEndpoint({
    meta: {
        displayName: "Reddit Subreddit Info",
        summary:
            "Get a subreddit: title, description, subscriber count, creation date, type, language and rules.",
        description:
            "Get one subreddit with its title, public and sidebar description, subscriber count, creation date, type, language, over-18 flag, icon, banner, colours, which post types it allows and, with `rules`, the full rule list. Suited to community research and checking a subreddit before posting or monitoring it. List its posts with scrappa#reddit/subreddit/posts.",
        docsUrl: "https://scrappa.co/docs/reddit-api/reddit_subreddit_about",
        categories: ["reddit"],
        notes: [
            "`subreddit` is required, without the r/. `rules` (true or false) adds the rule list.",
        ],
    },
    request: { method: "GET", path: "/reddit/subreddit" },
    input: {
        schema: {
            queryParams: zRedditSubredditQueryParams,
        },
    },
});
