# CustomerLens

**Customer retention and revenue analytics for commerce teams**

[Live dashboard](https://kanishkfinds.github.io/CustomerLens/) · [Model performance](#model-performance) · [Industry applications](#industry-applications) · [Build and deployment](https://github.com/kanishkfinds/CustomerLens/actions/workflows/pages.yml)

CustomerLens connects purchase history to retention decisions. Revenue teams can separate growth in order volume from changes in basket size. Lifecycle marketing teams can identify when repeat purchases decline, inspect the customers behind that decline and export an audience for a measured campaign.

The public demo covers **38,015 simulated orders from 9,000 customers** between January 2023 and December 2025. All figures below come from this reproducible dataset.

![CustomerLens dashboard showing revenue trends, customer segments, cohort retention and recommended actions](docs/overview.png)

## Commercial performance

In 2025, gross sales increased **50.5%** over the preceding year. Order volume grew **39.9%**, while average order value rose **7.6%**. Most of the growth came from additional orders. The next question for a retention team is whether recent acquisition cohorts sustain that purchasing activity.

| 2025 metric | Result | Year-over-year change | Business question |
| --- | ---: | ---: | --- |
| Gross sales | $2,234,717 | +50.5% | How much positive order revenue did the business record? |
| Unique purchasers | 5,014 | +31.6% | How many distinct customers placed an order? |
| Orders | 18,957 | +39.9% | Did purchase volume keep pace with customer growth? |
| Average order value | $117.88 | +7.6% | How much did customers spend per order? |

The dashboard compares equal calendar periods ending in the latest observed month. An incomplete final month can depress the comparison. Customer profiles and segments use the full available history, so the all-time customer count can exceed the period total.

## Operating decisions

| Team | Decision | Evidence in CustomerLens | Outcome to measure |
| --- | --- | --- | --- |
| Growth | Which acquisition cohorts warrant further investment? | Monthly customer and revenue retention at comparable cohort ages | Repeat purchase rate and sales per acquired customer |
| Lifecycle marketing | Who should receive a second-order offer? | First-time buyers grouped by days since purchase | Incremental second orders versus a control group |
| Customer success | Which previously active accounts merit outreach? | Estimated inactivity risk, order history and historical spend | Reactivation rate and outreach cost per recovered account |
| Finance | How exposed is revenue to a small customer group? | Top-quintile revenue share and segment sales | Changes in revenue concentration over time |

### Retention and customer value

- **Cohort retention** measures the share of a first-purchase cohort that orders in a given later month. Customers can skip months and return. The retention curve includes only cohorts old enough to reach each month.
- **Revenue retention** compares those cohorts’ sales in a later month with their first-month sales. It can exceed 100% when repeat buyers spend more.
- **Customer segmentation** assigns eight groups using recency, frequency and monetary value. Fixed thresholds make assignments easy to audit. The thresholds require review when order cadence or currency changes.
- **Customer value** combines observed lifetime sales with a projection based on the last 365 days of spending. The projection assumes a constant spending rate and excludes margin, acquisition cost and discounting.

## Model performance

CustomerLens estimates the probability that a recently active customer will place **no order within a selected horizon**. A gap in purchasing can be temporary. The dashboard separately classifies customers whose last purchase was more than 90 days ago as inactive.

### Historical validation

The model uses L2-regularized logistic regression with purchase recency, order frequency, average order value and observed customer tenure. Each horizon uses a separate historical snapshot and a 50% classification cutoff. The baseline always predicts the more frequent outcome in that validation sample.

| Forecast horizon | Customers evaluated | Accuracy | Majority baseline | Precision | Recall |
| --- | ---: | ---: | ---: | ---: | ---: |
| 30 days | 2,324 | 67.3% | 54.3% | 67.7% | 76.0% |
| 60 days | 2,284 | 68.9% | 56.2% | 68.8% | 53.2% |
| **90 days** | **2,257** | **68.1%** | **58.1%** | **66.4%** | **48.4%** |
| 180 days | 2,113 | 63.0% | 59.0% | 57.5% | 37.7% |
| 365 days | 1,894 | 58.3% | 58.3% | 50.0% | 34.3% |

Accuracy measures correct classifications across all eligible customers. Precision measures how many flagged customers subsequently made no purchase. Recall measures how many of all customers who made no purchase were flagged.

The 90-day model exceeded its baseline by **10.0 percentage points**. The 365-day model matched its baseline. The annual results provide no accuracy advantage for prioritizing outreach.

### Campaign targeting trade-off

Of 2,257 eligible customers on October 2, 2025, 945 placed no order through December 31. The cutoff determines how many of those customers a campaign can reach.

| 90-day risk cutoff | Customers flagged | Subsequently inactive | Purchased again | Precision | Recall |
| --- | ---: | ---: | ---: | ---: | ---: |
| 50% · evaluation cutoff | 688 | 457 | 231 | 66.4% | 48.4% |
| 70% · high-risk audience | 82 | 67 | 15 | 81.7% | 7.1% |

A team with capacity for 100 personal calls could review the 82 high-risk accounts first. That shortlist misses 878 customers who subsequently made no purchase. A lower-cost email campaign could test the broader audience instead.

**Business impact requires a separate experiment.** Randomly hold out part of the eligible audience, compare repeat purchases over the same horizon and deduct incentive and contact costs from incremental gross profit. These benchmarks measure predictive performance only. They provide no evidence of campaign lift or realized savings.

<details>
<summary>Validation protocol and reproducibility</summary>

For horizon H and final observation date T, training features use purchases through T − 2H. Training labels use the following H days. Validation features use purchases through T − H, and outcomes cover the final H days. Customers can appear at both dates. Eligibility requires a purchase within the preceding 90 days.

Scoring requires at least 50 training customers, both outcome classes and 30 validation customers. Each horizon has one synthetic temporal holdout. Before operational use, evaluate multiple time windows on representative transactions, check probability calibration and review contact costs.

Run `node scripts/benchmark.js` with Node.js 24 to reproduce both cutoffs, sample sizes and confusion counts. The [benchmark](scripts/benchmark.js) uses the same fixed-seed generator and [analytics engine](analytics.js) as the dashboard.

</details>

## Industry applications

The analytical unit is a customer with dated, paid transactions. The following examples describe potential adaptations. The published benchmarks cover retail only.

| Industry | Transaction event | Decision supported | Adaptation required |
| --- | --- | --- | --- |
| Subscription software | Paid invoice per account | Prioritize renewal conversations | Align risk windows with billing cycles and distinguish cancellations from failed payments |
| B2B distribution | Fulfilled wholesale order | Identify accounts overdue for replenishment | Establish reorder intervals by product family and account size |
| Travel and hospitality | Completed stay or booking | Evaluate seasonal return visits | Compare equivalent travel seasons and exclude cancelled stays |
| Online education | Paid course enrollment | Identify opportunities for follow-on courses | Separate one-time programs from recurring learning paths |
| Fitness and wellness | Membership renewal or class-pack purchase | Time renewal reminders | Incorporate plan duration, pauses and expiry dates |

## Data handling and architecture

CustomerLens runs in the browser. React and Recharts render the interface. JavaScript handles order validation, customer aggregation, cohort calculations and model fitting. IndexedDB retains one imported dataset per browser origin. The static deployment requires no application server or external model API.

| Area | Implementation |
| --- | --- |
| Input | CSV or first XLSX worksheet, up to 15 MB and 100,000 rows |
| Required fields | Customer ID, order ID, purchase date and either revenue or quantity with unit price |
| Data quality | Column mapping, preview, invalid-line counts, duplicate detection and order aggregation |
| Reporting | CSV, Excel, SVG trend charts and browser print-to-PDF |
| Ask Lens | Keyword matching across four topics using calculated metrics |
| Storage | Local persistence with dataset deletion under **Data sources** |

Use pseudonymous identifiers and a single currency. Currency preferences change display symbols only. The application has no account-level access controls or cloud synchronization. Avoid sensitive records on shared devices. Deleting local data leaves exported files intact.

<details>
<summary>Transaction format and reconciliation rules</summary>

```csv
CustomerID,OrderID,Date,Revenue
A01,101,2025-01-04,50
A01,102,2025-02-09,90
B02,103,2025-02-10,45
```

Dates use YYYY-MM-DD or native Excel dates. The importer excludes non-positive amounts, missing identifiers, invalid dates and order IDs beginning with C followed by a digit. Revenue takes precedence over quantity multiplied by unit price.

Identical mapped lines are removed. Distinct lines with the same customer, order and date are summed. Pre-aggregate orders when legitimate line items have identical mapped values. Reconcile totals against gross positive sales before returns.

</details>

## Engineering and deployment

Use Node.js 24 and npm. The lockfile pins dependencies for local and CI builds.

```sh
npm ci
npm test
node scripts/benchmark.js
npm run dev
```

Run `npm run build` and `npx vite preview` for a production preview. The [GitHub Actions workflow](.github/workflows/pages.yml) runs the test suite, builds the application and publishes the `dist` directory to GitHub Pages on pushes to the main branch.

## Attribution

The analytical concept draws on [Harsha Gotan’s CustomerLens](https://github.com/Harsha-Gotan/CustomerLens-Cohort-Retention-Intelligence). This implementation uses an independent JavaScript analytics engine, synthetic transaction generator and web interface. Icons by Lucide. Typography by DM Sans.
