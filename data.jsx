import React, { useState, useMemo } from "react";
import Papa from "papaparse";
import { clean, iso } from "./analytics";
export function csv(data, name = "CustomerLens") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([Papa.unparse(data, { escapeFormulae: true })], {
      type: "text/csv",
    }),
  );
  a.download = name + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export async function excel(data) {
  let { default: write } = await import("write-excel-file/browser");
  await write(
    [Object.keys(data[0]), ...data.map(Object.values)].map((row) =>
      row.map((value) => ({ value })),
    ),
  ).toFile("CustomerLens.xlsx");
}
export function Upload({ save }) {
  let [file, F] = useState(),
    [mapping, M] = useState([]),
    [error, E] = useState("");
  async function load(f) {
    if (!f) return;
    try {
      F(null);
      E("Reading file…");
      if (f.size > 15000000) throw Error("Choose a file smaller than 15 MB.");
      let [head, ...rows] = f.name.endsWith(".xlsx")
        ? await (await import("read-excel-file/browser")).readSheet(f)
        : Papa.parse(await f.text(), { skipEmptyLines: true }).data;
      if (!rows.length || rows.length > 100000 || head.length < 4)
        throw Error("Expected 4+ columns and 1–100,000 rows.");
      M(
        [
          /^(customer|client|user)(id|number)?$/,
          /^(invoice|order|transaction)(no|id|number)?$/,
          /date/,
          /^(amount|revenue|sales|total|ordertotal|value)$/,
          /quantity|qty/,
          /price/,
        ].map((re) =>
          head.findIndex((x) =>
            re.test(
              String(x)
                .toLowerCase()
                .replace(/[^a-z]/g, ""),
            ),
          ),
        ),
      );
      F({ head, rows, name: f.name });
      E("");
    } catch (e) {
      E(e.message);
    }
  }
  let preview = useMemo(
    () => file && clean(file.rows.map((row) => mapping.map((i) => row[i]))),
    [file, mapping],
  );
  let selected = mapping.filter((i) => i >= 0);
  return (
    <>
      <p>
        Choose a CSV or XLSX file with ISO dates (YYYY-MM-DD), order IDs,
        customer IDs and positive sales amounts. Files stay in this browser.
      </p>
      <input
        type="file"
        accept=".csv,.xlsx"
        onChange={(e) => load(e.target.files[0])}
      />
      <p>{error}</p>
      <button
        onClick={() =>
          csv(
            [
              {
                CustomerID: "A01",
                OrderID: "123",
                Date: "2025-12-01",
                Revenue: 120,
              },
            ],
            "Template",
          )
        }
      >
        Download template
      </button>
      {file && (
        <>
          <p>
            Map revenue or both quantity and unit price. Revenue takes
            precedence. Identical mapped lines are removed, including any
            legitimate repeats. Orders beginning with C followed by a digit are
            treated as cancellations.
          </p>
          {[
            "Customer",
            "Order",
            "Date",
            "Revenue",
            "Quantity",
            "Unit price",
          ].map((x, i) => (
            <label key={x}>
              {x}
              <select
                value={mapping[i]}
                onChange={(e) =>
                  M(mapping.map((v, j) => (j === i ? +e.target.value : v)))
                }
              >
                <option value={-1}>Skip</option>
                {file.head.map((h, j) => (
                  <option key={j} value={j}>
                    {String(h)}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <p>
            {preview.rows.length} orders · {preview.invalid} invalid lines ·{" "}
            {preview.duplicates} duplicates
          </p>
          {preview.rows.slice(0, 3).map((o, i) => (
            <small key={i}>
              {o.id} · {iso(o.t)} · {o.value.toFixed(2)}
              <br />
            </small>
          ))}
          <p />
          <button
            className="primary"
            disabled={
              !preview.rows.length || selected.length !== new Set(selected).size
            }
            onClick={() => save({ ...preview, name: file.name })}
          >
            Replace local dataset
          </button>
        </>
      )}
    </>
  );
}
