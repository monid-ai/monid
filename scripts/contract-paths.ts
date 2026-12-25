/**
 * The contract surface `deno task version:check` guards: a change to any
 * of these files requires the engine version (engine/deno.json) to differ
 * from base. Kept in its own module so scripts/contract-paths.test.ts can
 * check the list against the tree.
 */
export const CONTRACT_PATHS: readonly string[] = [
    "engine/fn-utils.ts", // JsonUtil + MoneyUtil impls (hook ABI surface)
    "engine/link.ts", // linking + slot-contract wrapping semantics
    "engine/request.ts", // input validation + query serialization
    "engine/interfaces/mod.ts", // PreparedRequest shape (lives HERE, not request.ts)
    "engine/transport.ts", // wire encoding of the prepared request
    "engine/media.ts", // the URL-relay guard, caps and multipart encoder
    "shared/core/schema/common/http.ts", // HttpRequestParts (the auth-fn contract)
    "shared/core/schema/common/media.ts", // the media plan/descriptor/artifact port (add-media-transports)
    "engine/auth.ts", // injection procedure
    "shared/core/schema/hooks/to-request.ts", // fn slot schemas (the ABI)
    "shared/core/schema/hooks/from-response.ts",
    "shared/core/schema/hooks/auth-inject.ts",
    "shared/core/schema/hooks/usage-consolidate.ts",
    "shared/core/schema/hooks/usage-evidence.ts",
    "shared/core/schema/hooks/lifecycle.ts", // the async hook family (utils.http/log, outcomes)
    "shared/core/schema/hooks/ctx.ts", // ctx shapes + carriers (the ABI)
    "shared/core/schema/sections/lifecycle.ts", // lifecycle def section
    "shared/core/schema/sections/timeouts.ts", // timeouts shape (pollMs)
    "shared/core/schema/common/ids.ts", // endpoint identity FORMAT (a doc
    //   minted with an id shape an older engine rejects is a format change)
    "shared/core/schema/endpoint/doc.ts", // structural doc format
    "shared/core/schema/provider/doc.ts", // provider doc format
    "shared/core/schema/meta/base.ts", // meta shapes the docs COMPOSE — a field
    "shared/core/schema/meta/endpoint.ts", //   added here changes the doc format
    "shared/core/schema/meta/provider.ts", //   without touching doc.ts at all
    "shared/core/schema/bundle/sealed-unit.ts", // sealed unit shape
    "shared/core/schema/usage/unit.ts", // Unit enum
    "shared/core/schema/usage/usage.ts", // Usage shape
    "shared/core/schema/usage/monetary.ts", // MonetaryValue + MoneyUtil (the ABI)
    "shared/core/schema/run/input.ts", // RunInput (caller-facing shape)
    "shared/core/schema/run/result.ts", // RunResult/RunCompleted (result contract)
    "shared/core/schema/run/state.ts", // RunKind + zRunState/zStatePatch/timing
    "shared/core/schema/hooks/estimate.ts", // usage.estimate hook contract
    "shared/core/schema/zod-util.ts", // extractZodDiscriminatorKeys (derived enums)
    "shared/core/schema/usage/model/per-call.ts", // the rate-free model algebra —
    "shared/core/schema/usage/model/per-unit.ts", //   one kind per file (D18/D19)
    "shared/core/schema/usage/model/scalar.ts",
    "shared/core/schema/usage/model/composite.ts",
    "shared/core/schema/usage/model/free.ts",
    "shared/core/schema/usage/model/consumes.ts", // zConsumes + zCreditSystem
    "shared/core/schema/usage/model/mod.ts",
    "shared/core/schema/sections/usage.ts", // usage def section (model/estimate)
    "shared/core/schema/json/util.ts", // JsonUtil interface (the ABI) + JsonPathError
    "shared/core/schema/resource/usage.ts", // the resource family (0.4.0):
    "shared/core/schema/resource/def.ts", //   the rate card + def shape
    "shared/core/schema/resource/ops.ts", //   op ctx/outcomes + ResourceOpUtils
    "shared/core/schema/resource/row.ts", //   target/instance/query (reader port)
    "shared/core/schema/resource/doc.ts", //   resource doc format
    "shared/core/schema/sections/resource-binding.ts", // endpoint binding shape
    "shared/core/schema/sections/webhooks.ts", // webhook section shapes
    "shared/core/schema/hooks/resource-binding.ts", // seed/ensure contracts
    "shared/core/schema/hooks/webhooks.ts", // webhook fn contracts
    "config.yml", // contract constants
];
