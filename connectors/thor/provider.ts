import { defineProvider, presets, UsageModelKind } from "@shared/core";

/**
 * Thor (thor-api.com) — NBA and NFL player data for props.
 * Authenticated REST against `https://thor-api.com/v1`, auth
 * `X-API-Key` (a free sandbox key needs only an email; paid plans raise the
 * limits).
 *
 * Thor does not sell odds or lines. It answers what an odds feed cannot: how
 * a player finished against the consensus closing line (the last line
 * before the game across major US books), and why — the prop autopsy says
 * whether he had his usual minutes (NBA) or snaps (NFL) or a blowout, foul
 * trouble, an early exit or overtime decided the result.
 *
 * Billing: FREE for its first month in the catalog; a follow-up change
 * moves it to a flat PER_CALL $0.002 in one USD pool. Thor's responses
 * carry no usage receipt, so there is no vendor meter to consolidate.
 */
export default defineProvider({
    name: "thor",
    meta: {
        displayName: "Thor",
        summary:
            "NBA and NFL player data for props: hit rates against the closing line, why each prop went over or under, and tonight's NBA minutes forecast.",
        description:
            "NBA and NFL player prop research data. For any NBA player and " +
            "market (points, rebounds, assists, threes made, field goals, " +
            "twos and threes attempted): how often he went over the " +
            "consensus closing line in his last 5, 10 and 20 games and the " +
            "season, and a per-game autopsy that says whether the result " +
            "was decided by what he did with his usual minutes or by " +
            "minutes (blowout, foul trouble, early exit, overtime, a coach's " +
            "decision) — with a clean hit rate that leaves those games out. " +
            "Also tonight's slate per market (averages, minutes, usage, hit " +
            "rates, opponent rank), a minutes forecast for every player on " +
            "it, and one night's results by reason. For the NFL: the same " +
            "record and autopsy for receptions, receiving, rushing and " +
            "passing yards, passing touchdowns and anytime touchdown, " +
            "with offense snap share in place of minutes. Does not return " +
            "odds, lines from a named book or betting advice: bring the " +
            "line from an odds feed.",
        homepageUrl: "https://thor-api.com",
        docsUrl: "https://thor-api.com/docs",
        categories: ["sports-data"],
    },
    auth: { inject: presets.auth.header("X-API-Key") },
    request: { baseUrl: "https://thor-api.com" },
    timeouts: { requestMs: 15_000, runMs: 20_000 },
    usage: {
        // FREE for the launch month; becomes PER_CALL $0.002 (one USD
        // `default` pool) in a follow-up change — a MODEL change.
        model: { kind: UsageModelKind.FREE },
    },
});
