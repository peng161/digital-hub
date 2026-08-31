import fs from "node:fs/promises";
import { SpreadsheetFile, Workbook } from "@oai/artifact-tool";

const outputDir = "/Users/puan/Documents/Codex/2026-08-01/i-w/outputs/digital-hub/artifacts";
const previewPath = "/Users/puan/Documents/Codex/2026-08-01/i-w/outputs/digital-hub/.build-site-register/site-register-preview.png";

const workbook = Workbook.create();
const register = workbook.worksheets.add("Site Register");
const guide = workbook.worksheets.add("Update Guide");

register.showGridLines = false;
register.freezePanes.freezeRows(4);
register.getRange("A1:I1").merge();
register.getRange("A1").values = [["Digital Hub Site Maintenance Register"]];
register.getRange("A2:I2").merge();
register.getRange("A2").values = [["Use this register to confirm ownership and review dates. Process owners remain responsible for authoritative content; P&C coordinates the site."]];
register.getRange("A4:I14").values = [
  ["Section", "Content owner", "Supporting owner", "Review trigger", "Last reviewed", "Review interval (days)", "Next scheduled review", "Status", "Official source / maintenance file"],
  ["Home", "P&C team", "Site administrator", "When site purpose or navigation changes", new Date("2026-08-18"), 180, null, null, "Digital Hub Team Site"],
  ["Getting Started", "P&C team", "HR Business Partner and cluster leads", "When onboarding or organisation information changes", new Date("2026-08-18"), 180, null, null, "data/org-directory.xlsx and official staff portals"],
  ["Staff Movement", "P&C team", "Nominated P&C backup", "Whenever a new two-week movement list is issued", new Date("2026-08-18"), 14, null, null, "data/staff-movement.xlsx"],
  ["Training and SEM", "P&C team", "DH training coordinator", "When training approval or SEM guidance changes", new Date("2026-08-18"), 180, null, null, "data/site-links.xlsx and Staff Development Portal"],
  ["Procurement", "Procurement representative", "P&C team", "When policy, PCFA, PAA or AcO information changes", new Date("2026-08-18"), 90, null, null, "data/paa-directory.xlsx, data/acceptance-officers.xlsx and official Procurement sources"],
  ["Security clearance", "Security representative", "P&C team", "When Personnel Security guidance changes", new Date("2026-08-18"), 90, null, null, "Official Personnel Security guidance — confirm final links"],
  ["PMT and quality", "Relevant QMS representatives", "P&C team", "When PMT, QMS, PQRL or assurance guidance changes", new Date("2026-08-18"), 90, null, null, "Official controlled QMS libraries — confirm applicable links"],
  ["Folders", "P&C team", "Folder owners", "When a SharePoint location or owner changes", new Date("2026-08-18"), 90, null, null, "data/folder-directory.js"],
  ["Tools and systems", "P&C team", "Tool administrator", "When a tool, audience or link changes", new Date("2026-08-18"), 180, null, null, "data/site-links.xlsx and individual tool folders"],
  ["Community gallery", "P&C team", "Welfare activity coordinator", "When approved community photos are added", new Date("2026-08-18"), 180, null, null, "assets/community/gallery-data.js"],
];

register.getRange("G5").formulas = [["=E5+F5"]];
register.getRange("G5:G14").fillDown();
register.getRange("H5").formulas = [["=IF(TODAY()>G5,\"Review due\",\"Current\")"]];
register.getRange("H5:H14").fillDown();
register.getRange("E5:E14").format.numberFormat = "yyyy-mm-dd";
register.getRange("G5:G14").format.numberFormat = "yyyy-mm-dd";
register.getRange("F5:F14").format.numberFormat = "0";

register.getRange("A1:I1").format = { fill: "#123B5D", font: { bold: true, color: "#FFFFFF", size: 18 }, verticalAlignment: "center" };
register.getRange("A1:I1").format.rowHeight = 34;
register.getRange("A2:I2").format = { fill: "#EAF3FF", font: { color: "#334155", size: 10 }, wrapText: true, verticalAlignment: "center" };
register.getRange("A2:I2").format.rowHeight = 42;
register.getRange("A4:I4").format = { fill: "#0F6CBD", font: { bold: true, color: "#FFFFFF" }, wrapText: true, verticalAlignment: "center" };
register.getRange("A4:I4").format.rowHeight = 32;
register.getRange("A5:I14").format = { font: { color: "#1F2937", size: 10 }, verticalAlignment: "top", wrapText: true, borders: { insideHorizontal: { style: "thin", color: "#D9E2EC" } } };
register.getRange("A5:I14").format.rowHeight = 44;
register.getRange("A5:A14").format.font = { bold: true, color: "#123B5D" };
register.getRange("H5:H14").format.font = { bold: true };
register.getRange("A4:I14").format.borders = { preset: "outside", style: "thin", color: "#C8D5E3" };
register.getRange("H5:H14").conditionalFormats.add("containsText", { text: "Review due", format: { fill: "#FDE8E7", font: { color: "#B42318", bold: true } } });
register.getRange("H5:H14").conditionalFormats.add("containsText", { text: "Current", format: { fill: "#E8F5E9", font: { color: "#1E7A3E", bold: true } } });
register.getRange("A:A").format.columnWidth = 22;
register.getRange("B:C").format.columnWidth = 24;
register.getRange("D:D").format.columnWidth = 38;
register.getRange("E:E").format.columnWidth = 15;
register.getRange("F:F").format.columnWidth = 16;
register.getRange("G:G").format.columnWidth = 18;
register.getRange("H:H").format.columnWidth = 14;
register.getRange("I:I").format.columnWidth = 48;
const table = register.tables.add("A4:I14", true, "SiteMaintenanceRegister");
table.style = "TableStyleMedium2";
table.showBandedRows = true;

guide.showGridLines = false;
guide.getRange("A1:D1").merge();
guide.getRange("A1").values = [["How to maintain the Digital Hub site"]];
guide.getRange("A3:D7").values = [
  ["Step", "Who", "Action", "Outcome"],
  ["1", "Content owner", "Confirm the webpage summary and official source are still correct.", "Authoritative content is validated."],
  ["2", "Content owner", "Update the relevant Excel or source file when names, links or rules change.", "No code edit is needed for routine updates."],
  ["3", "P&C team", "Check presentation, links and the Last reviewed date in this register.", "The staff-facing guide remains clear and current."],
  ["4", "Site administrator", "Replace the relevant file on SharePoint and refresh the page.", "The update is available to staff."],
];
guide.getRange("A9:D9").merge();
guide.getRange("A9").values = [["Keep controlled documents in their official repositories. The Digital Hub site should explain what staff need to do and point them to the authoritative source."]];
guide.getRange("A1:D1").format = { fill: "#123B5D", font: { bold: true, color: "#FFFFFF", size: 18 }, verticalAlignment: "center" };
guide.getRange("A1:D1").format.rowHeight = 34;
guide.getRange("A3:D3").format = { fill: "#0F6CBD", font: { bold: true, color: "#FFFFFF" }, verticalAlignment: "center" };
guide.getRange("A4:D7").format = { wrapText: true, verticalAlignment: "top", borders: { insideHorizontal: { style: "thin", color: "#D9E2EC" } } };
guide.getRange("A4:D7").format.rowHeight = 52;
guide.getRange("A9:D9").format = { fill: "#FFF4CE", font: { bold: true, color: "#6B4F00" }, wrapText: true, verticalAlignment: "center" };
guide.getRange("A9:D9").format.rowHeight = 48;
guide.getRange("A:A").format.columnWidth = 10;
guide.getRange("B:B").format.columnWidth = 22;
guide.getRange("C:C").format.columnWidth = 58;
guide.getRange("D:D").format.columnWidth = 40;
guide.freezePanes.freezeRows(3);

await fs.mkdir(outputDir, { recursive: true });
const preview = await workbook.render({ sheetName: "Site Register", range: "A1:I14", scale: 1.25, format: "png" });
await fs.writeFile(previewPath, new Uint8Array(await preview.arrayBuffer()));
const output = await SpreadsheetFile.exportXlsx(workbook);
await output.save(`${outputDir}/site-register.xlsx`);

const inspect = await workbook.inspect({ kind: "table", range: "'Site Register'!A1:I14", include: "values,formulas", tableMaxRows: 20, tableMaxCols: 10, maxChars: 12000 });
console.log(inspect.ndjson);
const errors = await workbook.inspect({ kind: "match", searchTerm: "#REF!|#DIV/0!|#VALUE!|#NAME\\?|#N/A", options: { useRegex: true, maxResults: 100 }, summary: "formula error scan" });
console.log(errors.ndjson);
