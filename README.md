# CustomerLens

A browser-based customer analytics project built with React, Vite, Recharts and JavaScript. Start with 38,015 simulated orders from 9,000 customers, or import your own retail transactions. The demo requires no account, server or API key.

![CustomerLens dashboard](docs/overview.png)

## Try a two-minute investigation

1. Compare the last six months with the previous six on Overview.
2. Open Cohort retention. Select an M2 cell to inspect the shoppers who came back two months after their first observed order.
3. Open Churn prediction. Compare the 90-day model against its baseline, then inspect a high-risk customer's order history.
4. Open Recommendations, choose a group, and export a target list. Use Reports to save an executive summary through your browser's PDF printer.

## Run locally

With Node.js 24 and npm installed, run these commands in the project directory.

```sh
npm ci
npm test
npm run dev
```

Use the address printed by Vite. Append `#guide` to open the introduction on first load. For a production preview run `npm run build` followed by `npx vite preview`.

## Import rules

Data sources accepts CSV or the first sheet of an XLSX file, up to 15 MB and 100,000 rows. Use pseudonymous customer IDs, one currency and numeric amounts. Map revenue or quantity and unit price. Dates should be YYYY-MM-DD or native Excel dates.

```csv
CustomerID,OrderID,Date,Revenue
A01,101,2025-01-04,50
A01,102,2025-02-09,90
B02,103,2025-02-10,45
```

Identical mapped lines are deduplicated. Distinct lines with the same customer, order and date are summed. Pre-aggregate orders if separate products have identical prices and quantities. Cancellations starting with C and a digit, non-positive sales and missing identifiers are excluded. Totals represent gross positive sales, before returns. Changing currency only changes the displayed symbol.

One imported dataset persists in IndexedDB for this browser origin. Data sources can delete it. Avoid sensitive information on shared devices or origins. There is no cloud synchronization. Downloaded files are independent of browser storage.

## Methods and limitations

- The fixed-seed generator in analytics.js simulates 2023–2025 purchases. It deliberately includes growth, seasonal pricing and different repeat probabilities. No real shopper records are redistributed.
- KPIs compare equal calendar windows ending in the last observed month. A partial month or missing history can distort comparisons. All-time segments use simple recency, frequency and monetary thresholds documented in Project guide.
- Cohort percentages count unique purchasers in a given month divided by original group size. Customers can skip a month and return later. Revenue retention divides the same cohorts’ later sales by their initial sales.
- Churn prediction uses L2-regularized logistic regression. For horizon H, the training snapshot is at end minus 2H and validation at end minus H. Labels indicate no order over the following H days. Eligibility requires a purchase within 90 days. At least 50 training examples, both training classes and 30 validation examples are required.
- At H = 90 the demo reaches 68.1% accuracy against a 58.1% majority baseline on 2,257 validation customers. This single synthetic temporal holdout does not establish real-world accuracy or probability calibration.
- Lifetime value shows observed spend and a trailing-year run-rate projection. Ask Lens matches four topics by keyword and uses computed metrics. Recommendations are suggested experiments with no guaranteed uplift.

## Publish on GitHub Pages

Use a public GitHub repository on GitHub Free. In Settings → Pages choose GitHub Actions as the source. Push to main or master, or run Test and deploy CustomerLens from Actions. The included workflow installs locked dependencies, runs tests, builds and publishes only dist. Relative asset paths support project subdirectories. The deployment URL appears in the workflow run.

## Credit

The analytics concept was inspired by [Harsha Gotan's CustomerLens](https://github.com/Harsha-Gotan/CustomerLens-Cohort-Retention-Intelligence). This implementation uses an independent JavaScript pipeline, synthetic dataset and interface. Icons by Lucide and typography by DM Sans.
