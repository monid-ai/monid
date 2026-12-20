# UnitCostLab snapshot analysis

Choose a question and supply your own authorized, de-identified observations.
Each endpoint makes one synchronous analysis request. These endpoints do not
collect observations, create jobs, list saved reports or configure alerts.

| Question                                                      | Endpoint ID                                              | USD per successful analysis |
| ------------------------------------------------------------- | -------------------------------------------------------- | --------------------------: |
| Which pages rank but rarely appear as AI citations?           | `unitcostlab#v1/monitors/geo-vs-seo-visibility-monitor`  |                       $0.12 |
| Did hiring change after funding or a federal award?           | `unitcostlab#v1/monitors/funded-hiring-velocity-monitor` |                       $0.08 |
| How do reports and earnings dates line up with SEC events?    | `unitcostlab#v1/monitors/sec-rumor-earnings-clock`       |                       $0.06 |
| How did ad themes or sponsored search domains change?         | `unitcostlab#v1/monitors/competitor-ad-angle-tracker`    |                       $0.08 |
| Which reasons accompany actual SaaS switches?                 | `unitcostlab#v1/monitors/saas-churn-trigger-digest`      |                       $0.08 |
| Which references support a public disclosure before a cutoff? | `unitcostlab#v1/monitors/patent-prior-art-timeline`      |                       $0.12 |

## Check a price offline

From the repository root, load a synthetic fixture and estimate one call. This
command uses Deno and needs no provider key. The expected default credit amount
is 0.08 USD for one call.

```sh
slug=saas-churn-trigger-digest
body=$(deno eval '
  const fixture = JSON.parse(await Deno.readTextFile(Deno.args[0]));
  console.log(JSON.stringify({
    authorized_deidentified: true,
    input: fixture.calls[0].req.body.input
  }));
' "connectors/unitcostlab/fixtures/synthetic-$slug.json")
deno task engine:estimate "unitcostlab#v1/monitors/$slug" --body "$body"
```

Replace `slug` with the last component of another ID to try its sample. The
[public catalog](https://api.unitcostlab.com/v1/monitors) contains more examples
and the current provider prices.

## Before a paid run

- Obtain authorization for the data and cost. Submit only de-identified
  observations. Exclude secrets, signed URLs, personal information, actual
  prompts, full reviews and raw documents.
- Put the snapshot in `input` and explicitly set `authorized_deidentified` to
  `true`. Use at most 64 samples and keep the request within 64 KiB. The
  provider validates cross-field constraints before charging.
- Configure the prepaid provider key privately through Monid's credential store
  or `UNITCOSTLAB_CREDENTIALS_API_KEY`. Keep it out of the body and repository.
  The connector sends a bearer-authenticated POST to
  `https://api.unitcostlab.com/v1/monitors/preview` with the bound product and
  snapshot. The confirmation flag stays local.
- Reuse the same host run ID for a transport retry. A duplicate key can return
  HTTP 409 without a second charge. A fresh run can cost money.
- Success returns the report and coverage details. The usage record expresses
  the provider's cent-based debit in USD. Account balance is removed from
  success and error outputs. Check the response for coverage gaps before drawing
  conclusions.
