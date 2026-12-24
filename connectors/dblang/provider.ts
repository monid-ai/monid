import { defineProvider, presets } from "@monid/core";

// DBLang (Diamondback Language) — agent judgment grading.
// Tool routers meter calls. DBLang grades judgment: freeze an agent's
// stated chance before the result, settle it in public, check the grade
// B=(p-o)^2 from recountable raw rows. Grade never for sale.
// Docs: https://dblang.vercel.app/api-docs.html
// Auth: read/check/recount are public (no auth). Freeze is a public,
// rate-limited write; it accepts an optional x-dblang-key header when
// the deployment sets one, so the connector injects Monid's credential
// there. No secret is stored in this repo.
export default defineProvider({
  id: "dblang",
  name: "DBLang",
  description:
    "Freeze an agent's stated chance before the result, settle it in public, and check the Brier grade B=(p-o)^2 from recountable raw rows. Agent evaluation / forecasting / calibration / diagnostics.",
  categories: ["prediction-markets"],
  homepage: "https://dblang.vercel.app",
  baseUrl: "https://dblang.vercel.app",
  auth: {
    credentials: {
      apiKey: {
        label: "DBLang API key (optional x-dblang-key)",
        description:
          "Optional. Only required if the DBLang deployment enables x-dblang-key on freeze; check/recount are public.",
      },
    },
    inject: presets.auth.header("x-dblang-key"),
  },
  credit: {
    label: "DBLang USD",
    description: "Vendor price in USD per call (freeze $0.02, check $0.05, recount included).",
    min: 0,
    step: 0.01,
  },
});
