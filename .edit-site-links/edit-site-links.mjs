import fs from "node:fs/promises";
import { FileBlob, SpreadsheetFile } from "@oai/artifact-tool";

const root = "/Users/puan/Documents/Codex/2026-08-01/i-w/outputs/digital-hub";
const sourcePath = `${root}/public/data/site-links.xlsx`;
const previewBefore = `${root}/.edit-site-links/site-links-before.png`;
const previewAfter = `${root}/.edit-site-links/site-links-after.png`;
const outputPath = `${root}/artifacts/site-links.xlsx`;

const workbook = await SpreadsheetFile.importXlsx(await FileBlob.load(sourcePath));
const sheet = workbook.worksheets.getItemAt(0);
const used = sheet.getUsedRange();
const before = await workbook.render({ sheetName: sheet.name, autoCrop: "all", scale: 1.5, format: "png" });
await fs.writeFile(previewBefore, new Uint8Array(await before.arrayBuffer()));
console.log((await workbook.inspect({ kind: "table,computedStyle", sheetId: sheet.name, range: used.address, include: "values,formulas", tableMaxRows: 30, tableMaxCols: 8, maxChars: 8000 })).ndjson);

if (process.argv.includes("--edit")) {
  const values = used.values;
  const headerIndex = values.findIndex((row) => row.some((cell) => String(cell ?? "").trim().toLowerCase() === "key"));
  if (headerIndex < 0) throw new Error("Key heading was not found");
  const headers = values[headerIndex].map((cell) => String(cell ?? "").trim().toLowerCase());
  const keyIndex = headers.indexOf("key"), labelIndex = headers.includes("link name") ? headers.indexOf("link name") : headers.indexOf("label"), urlIndex = headers.indexOf("url"), notesIndex = headers.indexOf("notes");
  const existingIndex = values.findIndex((row, index) => index > headerIndex && String(row[keyIndex] ?? "").trim() === "headcountPlanner");
  const targetRow = existingIndex >= 0 ? existingIndex + 1 : used.rowCount + 1;
  const row = Array(Math.max(headers.length, 4)).fill(null);
  row[keyIndex] = "headcountPlanner";
  if (labelIndex >= 0) row[labelIndex] = "Annual Business Plan Headcount Planner";
  row[urlIndex] = "tools/headcount-planner/index{pageExtension}";
  if (notesIndex >= 0) row[notesIndex] = "Administrator workforce planning tool";
  sheet.getRangeByIndexes(targetRow - 1, 0, 1, row.length).values = [row];
  if (targetRow > headerIndex + 2) sheet.getRangeByIndexes(targetRow - 1, 0, 1, row.length).copyFrom(sheet.getRangeByIndexes(targetRow - 2, 0, 1, row.length), "all");
  sheet.getRangeByIndexes(targetRow - 1, 0, 1, row.length).values = [row];
  const afterRange = sheet.getUsedRange();
  const after = await workbook.render({ sheetName: sheet.name, autoCrop: "all", scale: 1.5, format: "png" });
  await fs.writeFile(previewAfter, new Uint8Array(await after.arrayBuffer()));
  await fs.mkdir(`${root}/artifacts`, { recursive: true });
  const output = await SpreadsheetFile.exportXlsx(workbook);
  await output.save(outputPath);
  console.log((await workbook.inspect({ kind: "table", sheetId: sheet.name, range: afterRange.address, include: "values,formulas", tableMaxRows: 30, tableMaxCols: 8, maxChars: 8000 })).ndjson);
  console.log((await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 100 }, summary: "formula error scan" })).ndjson);
}
