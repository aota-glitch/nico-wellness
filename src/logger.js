import fs from "node:fs";
import path from "node:path";

export function createOutputWriter(outputDir) {
  fs.mkdirSync(outputDir, { recursive: true });
  const results = [];
  const errors = [];

  return {
    addResult(result) {
      results.push(result);
    },
    addError(error) {
      errors.push(error);
    },
    flush() {
      fs.writeFileSync(path.join(outputDir, "migration-log.json"), `${JSON.stringify(results, null, 2)}\n`);
      fs.writeFileSync(path.join(outputDir, "errors.log"), errors.map(formatError).join("\n"));
      fs.writeFileSync(path.join(outputDir, "mapping-table.csv"), toCsv(results));
    }
  };
}

function formatError(error) {
  return `[${error.sourceUrl || "-"}] ${error.message || error}`;
}

function toCsv(results) {
  const rows = [["source_url", "status", "wp_id", "wp_link", "category", "message"]];
  for (const item of results) {
    rows.push([
      item.sourceUrl || "",
      item.status || "",
      item.wpId || "",
      item.wpLink || "",
      item.category || "",
      item.message || ""
    ]);
  }
  return rows.map((row) => row.map(csvCell).join(",")).join("\n");
}

function csvCell(value) {
  const text = String(value);
  if (/[",\n]/.test(text)) return `"${text.replace(/"/g, "\"\"")}"`;
  return text;
}
