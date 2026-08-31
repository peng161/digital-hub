"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { strFromU8, unzipSync } from "fflate";

type Area = "home" | "onboarding" | "folders" | "movement" | "training" | "procurement" | "security" | "quality" | "tools";
type CommunityPhoto = { file: string; category: string; title: string; meta?: string; alt: string; featured?: boolean };
type HubFolder = { category: string; name: string; description: string; url: string; owner?: string };
type HubIconName = "procurement" | "security" | "quality" | "training" | "document";
type SiteLinks = { staffMovement: string; staffMovementSource: string; staffDevelopmentPortal: string; trainingPlanner: string; semProgressAdvisor: string; headcountPlanner: string; pcfaList: string };
type SiteRegisterEntry = { area: Area; section: string; contentOwner: string; supportingOwner: string; reviewTrigger: string; lastReviewed: string; status: string; officialSource: string };
type StaffMovement = { name: string; startDate: string; endDate: string; summary: string };
type MovementSource = "none" | "shared" | "local";
type MovementPublishState = { status: "idle" | "publishing" | "shared" | "local" | "error"; message: string };
type OrgCluster = { code: string; name: string; description: string; onboardingFocus: string; displayOrder: number };
type OrgSubcluster = { clusterCode: string; code: string; name: string; description: string; onboardingFocus: string; displayOrder: number };
type OrgPerson = { scopeType: "DSTA" | "DSTA Group" | "DH" | "Cluster" | "Sub-cluster"; scopeName: string; name: string; role: string; photoFile: string; reportsTo: string; contact: string; displayOrder: number; show: boolean };
type DstaEntity = { groupCode: string; groupName: string; purpose: string; name: string; code: string; displayOrder: number };
type OrgDirectory = { dstaEntities: DstaEntity[]; clusters: OrgCluster[]; subclusters: OrgSubcluster[]; people: OrgPerson[] };

const fallbackSiteRegister: Record<Area, SiteRegisterEntry> = {
  home: { area: "home", section: "Home", contentOwner: "P&C team", supportingOwner: "Site administrator", reviewTrigger: "When the site purpose or navigation changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Digital Hub Team Site" },
  onboarding: { area: "onboarding", section: "Getting Started", contentOwner: "P&C team", supportingOwner: "HR Business Partner and cluster leads", reviewTrigger: "When onboarding or organisation information changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Organisation directory and official staff portals" },
  folders: { area: "folders", section: "Folders", contentOwner: "P&C team", supportingOwner: "Folder owners", reviewTrigger: "When a SharePoint location or owner changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "SharePoint folder directory" },
  movement: { area: "movement", section: "Staff Movement", contentOwner: "P&C team", supportingOwner: "Nominated P&C backup", reviewTrigger: "Whenever a new two-week movement list is issued", lastReviewed: "2026-08-18", status: "Current", officialSource: "Shared Staff Movement Excel list" },
  training: { area: "training", section: "Training and SEM", contentOwner: "P&C team", supportingOwner: "DH training coordinator", reviewTrigger: "When training approval or SEM guidance changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Staff Development Portal and official SEM guidance" },
  procurement: { area: "procurement", section: "Procurement", contentOwner: "Procurement representative", supportingOwner: "P&C team", reviewTrigger: "When policy, PCFA, PAA or AcO information changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Official Procurement sources" },
  security: { area: "security", section: "Security clearance", contentOwner: "Security representative", supportingOwner: "P&C team", reviewTrigger: "When Personnel Security guidance changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Official Personnel Security guidance" },
  quality: { area: "quality", section: "PMT and quality", contentOwner: "Relevant QMS representatives", supportingOwner: "P&C team", reviewTrigger: "When PMT, QMS, PQRL or assurance guidance changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Official controlled QMS libraries" },
  tools: { area: "tools", section: "Tools and systems", contentOwner: "P&C team", supportingOwner: "Tool administrator", reviewTrigger: "When a tool, audience or link changes", lastReviewed: "2026-08-18", status: "Current", officialSource: "Individual tool folders" },
};

const MOVEMENT_STORAGE_KEY = "digital-hub-staff-movement-xlsx-v2";
const dateKey = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
const parseMovementDate = (value: string) => {
  const text = value.trim();
  if (!text) return null;
  if (/^\d+(\.\d+)?$/.test(text)) {
    const date = new Date(Date.UTC(1899, 11, 30) + Number(text) * 86400000);
    return Number.isNaN(date.getTime()) ? null : new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  }
  const dmy = text.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
  if (dmy) {
    const year = Number(dmy[3]) < 100 ? 2000 + Number(dmy[3]) : Number(dmy[3]);
    const date = new Date(year, Number(dmy[2]) - 1, Number(dmy[1]));
    return Number.isNaN(date.getTime()) ? null : date;
  }
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate());
};

function parseMovementWorkbook(buffer: ArrayBuffer): StaffMovement[] {
  const rows = workbookRowsBySheet(buffer), headerRow = rows.findIndex((row) => row.some((cell) => cell.trim().toLowerCase() === "name") && row.some((cell) => cell.trim().toLowerCase() === "period"));
  if (headerRow < 0) throw new Error("The Excel file needs Name and Period columns");
  const headers = rows[headerRow].map((cell) => cell.trim().toLowerCase()), nameIndex = headers.indexOf("name"), periodIndex = headers.indexOf("period"), records: StaffMovement[] = [];
  rows.slice(headerRow + 1).forEach((row) => {
    const name = row[nameIndex]?.trim(), period = row[periodIndex]?.trim();
    if (!name || !period) return;
    const parts = period.split(/\s+(?:to|until|through|–|—|-)+\s+/i).filter(Boolean);
    const start = parseMovementDate(parts[0]), end = parseMovementDate(parts[1] || parts[0]);
    if (!start || !end) return;
    records.push({ name, summary: "Staff movement", startDate: dateKey(start), endDate: dateKey(end < start ? start : end) });
  });
  return records.filter((record, index, all) => all.findIndex((item) => `${item.name}|${item.startDate}|${item.endDate}` === `${record.name}|${record.startDate}|${record.endDate}`) === index);
}

function HubIcon({ name }: { name: HubIconName }) {
  if (name === "training") return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3 10 9-5 9 5-9 5-9-5Z" /><path d="M7 12.5V17c3 2.4 7 2.4 10 0v-4.5M21 10v6" /></svg>;
  if (name === "security") return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4" /><path d="M12 3v3M21 12h-3M12 21v-3M3 12h3" /></svg>;
  if (name === "quality") return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" /></svg>;
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Z M14 2v6h6M8 13h8M8 17h8" /></svg>;
}

function SecurityTopicIcon({ title }: { title: string }) {
  const common = { className: "security-topic-icon", viewBox: "0 0 24 24", "aria-hidden": true } as const;
  if (title === "Before leaving your desk") return <svg {...common}><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2" /></svg>;
  if (title === "Classified documents") return <svg {...common}><path d="M6 3h9l3 3v15H6zM15 3v4h4" /><path d="M9 12h6M9 16h4" /><circle cx="17.5" cy="16.5" r="3.5" /><path d="m16 16.5 1 1 2-2" /></svg>;
  if (title === "USB and USB-C devices") return <svg {...common}><path d="M12 3v13M12 3l-2 2M12 3l2 2M12 9h4l2-2M18 7v3M12 13H8l-2 2" /><circle cx="6" cy="17" r="2" /><rect x="10" y="16" width="4" height="4" rx="1" /><path d="M4 4l16 16" /></svg>;
  if (title === "Project clearance") return <svg {...common}><path d="M12 3 5 6v5c0 4.7 2.8 8 7 10 4.2-2 7-5.3 7-10V6z" /><path d="m9 12 2 2 4-5" /></svg>;
  if (title === "Camera phones") return <svg {...common}><rect x="7" y="2.5" width="10" height="19" rx="2" /><circle cx="12" cy="17.5" r=".7" /><path d="M4 5l16 14" /></svg>;
  if (title === "File transfer") return <svg {...common}><path d="M12 3v12M8 7l4-4 4 4M5 14v6h14v-6" /></svg>;
  if (title === "Equipment at MINDEF") return <svg {...common}><rect x="3" y="5" width="18" height="12" rx="2" /><path d="M8 21h8M12 17v4" /></svg>;
  if (title === "Visitors and parking") return <svg {...common}><circle cx="9" cy="8" r="3" /><path d="M3 20c.6-4 2.6-6 6-6s5.4 2 6 6M17 8h4M19 6v4" /></svg>;
  return <svg {...common}><path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h5" /></svg>;
}

function OnboardingTopicIcon({ section, title }: { section: string; title: string }) {
  if (section === "security") return <SecurityTopicIcon title={title} />;
  const common = { className: "onboarding-topic-icon", viewBox: "0 0 24 24", "aria-hidden": true } as const;
  if (/laptop|computer/i.test(title)) return <svg {...common}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></svg>;
  if (/outlook|communication/i.test(title)) return <svg {...common}><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></svg>;
  if (/osn|access/i.test(title)) return <svg {...common}><path d="M12 3 5 6v5c0 4.7 2.8 8 7 10 4.2-2 7-5.3 7-10V6z" /><path d="m9 12 2 2 4-5" /></svg>;
  if (/it help|it requests|technical/i.test(title)) return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M9.8 9a2.4 2.4 0 1 1 3.4 2.2c-.8.4-1.2.9-1.2 1.8M12 17h.01" /></svg>;
  if (/time logging/i.test(title)) return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>;
  if (/reference|report|particular|claim|leave/i.test(title)) return <svg {...common}><path d="M6 3h9l3 3v15H6zM15 3v4h4M9 12h6M9 16h5" /></svg>;
  if (/salary/i.test(title)) return <svg {...common}><rect x="3" y="6" width="18" height="12" rx="2" /><circle cx="12" cy="12" r="3" /><path d="M6 9h.01M18 15h.01" /></svg>;
  if (/wear|dress|attire/i.test(title)) return <svg {...common}><path d="m8 4 2.5-1.5h3L16 4l4 2-2 5-2-1v11H8V10l-2 1-2-5z" /><path d="M10.5 2.5a2 2 0 0 0 3 0" /></svg>;
  if (/team|supervisor|buddy|people/i.test(title)) return <svg {...common}><circle cx="9" cy="8" r="3" /><circle cx="17" cy="10" r="2" /><path d="M3 20c.6-4 2.6-6 6-6s5.4 2 6 6M15 15c3 0 4.5 1.6 5 5" /></svg>;
  if (/wellbeing|recreation/i.test(title)) return <svg {...common}><path d="M12 21S4 16.5 4 10a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.5-8 11-8 11Z" /></svg>;
  if (/facility|office|workplace/i.test(title)) return <svg {...common}><path d="M4 21V5l8-3 8 3v16M8 8h1M8 12h1M15 8h1M15 12h1M10 21v-5h4v5" /></svg>;
  return <svg {...common}><circle cx="12" cy="12" r="9" /><path d="M12 8v5M12 17h.01" /></svg>;
}

const pageExtension = () => typeof window !== "undefined" && window.location.pathname.toLowerCase().endsWith(".aspx") ? ".aspx" : ".html";
const applyPageExtension = (url: string) => url.replaceAll("{pageExtension}", pageExtension());
const defaultSiteLinks = (): SiteLinks => {
  const toolLinks = typeof window !== "undefined" ? window.DIGITAL_HUB_TOOL_LINKS : undefined;
  const procurementLinks = typeof window !== "undefined" ? window.DIGITAL_HUB_PROCUREMENT_LINKS : undefined;
  return {
    staffMovement: `index${pageExtension()}?area=movement`,
    staffMovementSource: "",
    staffDevelopmentPortal: "",
    trainingPlanner: toolLinks?.trainingPlanner || `tools/training-planner/index${pageExtension()}`,
    semProgressAdvisor: toolLinks?.semProgressAdvisor || `tools/sem-progress-advisor/index${pageExtension()}?embedded=1`,
    headcountPlanner: toolLinks?.headcountPlanner || `tools/headcount-planner/index${pageExtension()}`,
    pcfaList: procurementLinks?.pcfaList || "",
  };
};

function parseSiteLinksWorkbook(buffer: ArrayBuffer): Partial<SiteLinks> {
  const archive = unzipSync(new Uint8Array(buffer));
  const read = (path: string) => archive[path] ? strFromU8(archive[path]) : "";
  const workbookXml = new DOMParser().parseFromString(read("xl/workbook.xml"), "application/xml");
  const relationshipsXml = new DOMParser().parseFromString(read("xl/_rels/workbook.xml.rels"), "application/xml");
  const sheet = Array.from(workbookXml.getElementsByTagNameNS("*", "sheet"))[0];
  const relationshipId = sheet?.getAttribute("r:id") ?? sheet?.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const relationship = Array.from(relationshipsXml.getElementsByTagNameNS("*", "Relationship")).find((item) => item.getAttribute("Id") === relationshipId);
  const target = relationship?.getAttribute("Target") ?? "worksheets/sheet1.xml";
  const worksheetPath = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
  const worksheetXml = new DOMParser().parseFromString(read(worksheetPath), "application/xml");
  const sharedXml = read("xl/sharedStrings.xml");
  const sharedStrings = sharedXml ? Array.from(new DOMParser().parseFromString(sharedXml, "application/xml").getElementsByTagNameNS("*", "si")).map((item) => item.textContent ?? "") : [];
  const columnIndex = (reference: string) => reference.replace(/[^A-Z]/gi, "").toUpperCase().split("").reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  const rows = Array.from(worksheetXml.getElementsByTagNameNS("*", "row")).map((row) => {
    const values: string[] = [];
    Array.from(row.getElementsByTagNameNS("*", "c")).forEach((cell) => {
      const raw = cell.getElementsByTagNameNS("*", "v")[0]?.textContent ?? "";
      const value = cell.getAttribute("t") === "s" ? sharedStrings[Number(raw)] ?? "" : cell.getAttribute("t") === "inlineStr" ? cell.getElementsByTagNameNS("*", "is")[0]?.textContent ?? "" : raw;
      values[columnIndex(cell.getAttribute("r") ?? "A1")] = value.trim();
    });
    return values;
  });
  const headerIndex = rows.findIndex((row) => row.some((value) => value?.trim().toLowerCase() === "key") && row.some((value) => value?.trim().toLowerCase() === "url"));
  if (headerIndex < 0) throw new Error("Site Links headings were not found");
  const headers = rows[headerIndex].map((value) => value?.trim().toLowerCase());
  const keyIndex = headers.indexOf("key"), urlIndex = headers.indexOf("url"), result: Partial<SiteLinks> = {};
  rows.slice(headerIndex + 1).forEach((row) => {
    const key = row[keyIndex]?.trim() as keyof SiteLinks, url = row[urlIndex]?.trim();
    if (key && Object.prototype.hasOwnProperty.call(defaultSiteLinks(), key)) {
      const resolvedUrl = applyPageExtension(url || "");
      result[key] = resolvedUrl;
    }
  });
  return result;
}

function workbookRowsBySheet(buffer: ArrayBuffer, requestedSheet?: string): string[][] {
  const archive = unzipSync(new Uint8Array(buffer));
  const read = (path: string) => archive[path] ? strFromU8(archive[path]) : "";
  const xml = (path: string) => new DOMParser().parseFromString(read(path), "application/xml");
  const workbookXml = xml("xl/workbook.xml"), relationshipsXml = xml("xl/_rels/workbook.xml.rels");
  const sheets = Array.from(workbookXml.getElementsByTagNameNS("*", "sheet"));
  const sheet = requestedSheet ? sheets.find((item) => item.getAttribute("name")?.trim().toLowerCase() === requestedSheet.toLowerCase()) : sheets[0];
  if (!sheet) throw new Error(requestedSheet ? `${requestedSheet} sheet was not found` : "The workbook has no worksheets");
  const relationshipId = sheet.getAttribute("r:id") ?? sheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const relationship = Array.from(relationshipsXml.getElementsByTagNameNS("*", "Relationship")).find((item) => item.getAttribute("Id") === relationshipId);
  const target = relationship?.getAttribute("Target") ?? "";
  const worksheetPath = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
  const worksheetXml = xml(worksheetPath), sharedXml = read("xl/sharedStrings.xml");
  const sharedStrings = sharedXml ? Array.from(new DOMParser().parseFromString(sharedXml, "application/xml").getElementsByTagNameNS("*", "si")).map((item) => item.textContent ?? "") : [];
  const columnIndex = (reference: string) => reference.replace(/[^A-Z]/gi, "").toUpperCase().split("").reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  return Array.from(worksheetXml.getElementsByTagNameNS("*", "row")).map((row) => {
    const values: string[] = [];
    Array.from(row.getElementsByTagNameNS("*", "c")).forEach((cell) => {
      const raw = cell.getElementsByTagNameNS("*", "v")[0]?.textContent ?? "", type = cell.getAttribute("t");
      const value = type === "s" ? sharedStrings[Number(raw)] ?? "" : type === "inlineStr" ? cell.getElementsByTagNameNS("*", "is")[0]?.textContent ?? "" : raw;
      values[columnIndex(cell.getAttribute("r") ?? "A1")] = value.trim();
    });
    return values;
  });
}

function parseSiteRegisterWorkbook(buffer: ArrayBuffer): Partial<Record<Area, SiteRegisterEntry>> {
  const rows = workbookRowsBySheet(buffer, "Site Register");
  const headerRow = rows.findIndex((row) => row.some((cell) => cell?.trim().toLowerCase() === "section") && row.some((cell) => cell?.trim().toLowerCase() === "content owner"));
  if (headerRow < 0) throw new Error("Site Register headings were not found");
  const headers = rows[headerRow].map((cell) => cell?.trim().toLowerCase());
  const value = (row: string[], heading: string) => row[headers.indexOf(heading)]?.trim() ?? "";
  const areaBySection: Record<string, Area> = {
    home: "home", "getting started": "onboarding", folders: "folders", "staff movement": "movement",
    "training and sem": "training", procurement: "procurement", "security clearance": "security",
    "pmt and quality": "quality", "tools and systems": "tools",
  };
  const entries: Partial<Record<Area, SiteRegisterEntry>> = {};
  rows.slice(headerRow + 1).forEach((row) => {
    const section = value(row, "section"), area = areaBySection[section.toLowerCase()];
    if (!area) return;
    const reviewedValue = value(row, "last reviewed"), reviewedDate = parseMovementDate(reviewedValue);
    entries[area] = {
      area,
      section,
      contentOwner: value(row, "content owner") || fallbackSiteRegister[area].contentOwner,
      supportingOwner: value(row, "supporting owner") || fallbackSiteRegister[area].supportingOwner,
      reviewTrigger: value(row, "review trigger") || fallbackSiteRegister[area].reviewTrigger,
      lastReviewed: reviewedDate ? dateKey(reviewedDate) : fallbackSiteRegister[area].lastReviewed,
      status: value(row, "status") || fallbackSiteRegister[area].status,
      officialSource: value(row, "official source / maintenance file") || fallbackSiteRegister[area].officialSource,
    };
  });
  return entries;
}

function parseOrgDirectoryWorkbook(buffer: ArrayBuffer): OrgDirectory {
  const objects = (sheetName: string) => {
    const rows = workbookRowsBySheet(buffer, sheetName), headers = rows[0].map((value) => value.trim().toLowerCase());
    return rows.slice(1).filter((row) => row.some(Boolean)).map((row) => Object.fromEntries(headers.map((header, index) => [header, row[index]?.trim() ?? ""])));
  };
  const dstaEntities = objects("DSTA Structure").map((row) => ({ groupCode: row["group code"], groupName: row["group name"], purpose: row["purpose"], name: row["entity / programme centre"], code: row["entity code"], displayOrder: Number(row["display order"] || 99) })).filter((item) => item.groupCode && item.name).sort((a, b) => a.displayOrder - b.displayOrder);
  const clusters = objects("Clusters").map((row) => ({ code: row["cluster code"], name: row["cluster name"], description: row["description"], onboardingFocus: row["onboarding focus"], displayOrder: Number(row["display order"] || 99) })).filter((item) => item.code && item.code !== "DH").sort((a, b) => a.displayOrder - b.displayOrder);
  const subclusters = objects("Sub-clusters").map((row) => ({ clusterCode: row["cluster code"], code: row["sub-cluster code"], name: row["sub-cluster name"], description: row["description"], onboardingFocus: row["onboarding focus"], displayOrder: Number(row["display order"] || 99) })).filter((item) => item.clusterCode && item.name).sort((a, b) => a.displayOrder - b.displayOrder);
  const people = objects("People").map((row) => ({ scopeType: row["scope type"] as OrgPerson["scopeType"], scopeName: row["scope name"], name: row["name"], role: row["appointment / role"], photoFile: row["photo file"], reportsTo: row["reports to"], contact: row["email / contact"], displayOrder: Number(row["display order"] || 99), show: row["show in chart"].toLowerCase() !== "no" })).filter((item) => item.name && item.scopeName && item.show).sort((a, b) => a.displayOrder - b.displayOrder);
  if (!clusters.length || !subclusters.length) throw new Error("Cluster information is incomplete");
  return { dstaEntities, clusters, subclusters, people };
}

const fallbackOrgDirectory: OrgDirectory = {
  dstaEntities: [
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Advanced Systems","ASPC"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Air Systems","PC4"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Building & Infrastructure","BI/PC9"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","DSTA Master Planning & Systems Architecting","DMSA/PC3"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Land Systems","PC6"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Naval Systems","PC5"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Simulation & Training Systems Hub","STSH"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Systems Engineering & C3 Centre","SECC"],
    ["ENG","Engineering","Design and develop next-generation defence systems and capabilities","Systems Management","SM/PC10"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","C3 Development","C3D/PC8"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","Cybersecurity","CYBER"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","Digital Hub","DH"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","Enterprise Digital Services","EDS"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","MINDEF Digital Services","MDS"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","Information","INFO"],
    ["DIG","Digital","Create transformative digital and cyber defence solutions","Infocomm Infrastructure","ICI/PC11"],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Academy",""],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Chief Information Office","CIO"],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Corporate Communications",""],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Corporate Planning & Services","CPS"],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Human Resources","HR"],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Internal Audit",""],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Legal",""],
    ["CORP","Procurement & Corporate","Provide strategic vision, support and synergy for continued growth and relevance","Procurement","PC13"],
  ].map(([groupCode,groupName,purpose,name,code], index) => ({ groupCode, groupName, purpose, name, code, displayOrder: index + 1 })),
  clusters: [
    { code: "AI", name: "Artificial Intelligence (AI)", description: "Build and apply artificial intelligence capabilities across Digital Hub.", onboardingFocus: "Understand the engineering environment and your sub-cluster's technical channels.", displayOrder: 1 },
    { code: "CAPE", name: "Cloud & Platform Engineering (CAPE)", description: "Provide cloud, platform, DevSecOps and infrastructure capabilities.", onboardingFocus: "Understand platform access, operational responsibilities and the environments relevant to your role.", displayOrder: 2 },
    { code: "DE", name: "Digital Engineering (DE)", description: "Design, model and build digital products and engineering solutions.", onboardingFocus: "Understand your engineering practice, development environment and delivery rhythm.", displayOrder: 3 },
  ],
  subclusters: [
    ["AI","AIE","AI Engineering","Builds reusable AI engineering foundations that help teams develop, deploy and operate AI solutions reliably.",1],["AI","C3","C3","Applies AI to command, control and communications needs, turning operational data into usable solutions.",2],["AI","ROB","Robotics","Develops intelligent robotic and autonomous systems that can sense, decide and act in physical environments.",3],["AI","VIS","Visual","Builds visual AI solutions that interpret images and video for detection, recognition and analysis.",4],
    ["CAPE","APS","App Platform Service","Provides managed application platforms and shared services so product teams can build and run applications with less infrastructure overhead.",1],["CAPE","DSO","DevSecOps","Provides secure delivery pipelines, automation and engineering standards that help teams release software safely and consistently.",2],["CAPE","OCI","Ops Cloud Platform Services","Operates cloud platforms and supporting infrastructure to keep services secure, resilient, observable and available.",3],["CAPE","PET","Platform Enablement Team","Helps delivery teams adopt platforms through onboarding, technical guidance, reusable patterns and hands-on support.",4],["CAPE","SX","SX","Leads programme planning and coordination across stakeholders to keep outcomes, dependencies and timelines aligned.",5],
    ["DE","DIUX","DI&UX","Uses user research, design thinking and prototyping to turn real needs into intuitive digital experiences.",1],["DE","MS","M&S","Uses modelling, simulation and experimentation to explore concepts, test decisions and evaluate system performance.",2],["DE","SWE","Software Engineering","Designs and builds reliable, maintainable software products while strengthening shared engineering practices.",3],
  ].map(([clusterCode,code,name,description,displayOrder]) => ({ clusterCode: String(clusterCode), code: String(code), name: String(name), description: String(description), onboardingFocus: "", displayOrder: Number(displayOrder) })),
  people: [
    { scopeType: "DSTA", scopeName: "CE Office", name: "Mr Ng Chad-Son", role: "Chief Executive", photoFile: "ng-chad-son.png", reportsTo: "", contact: "", displayOrder: 1, show: true },
    { scopeType: "DSTA", scopeName: "CE Office", name: "Mr Roy Chan", role: "Deputy Chief Executive (Operations)", photoFile: "roy-chan.jpg", reportsTo: "Mr Ng Chad-Son", contact: "", displayOrder: 2, show: true },
    { scopeType: "DSTA", scopeName: "CE Office", name: "Mr Loke Mun Kwong", role: "Deputy Chief Executive (Strategic Development) and Deputy Chief Executive (National Engineering)", photoFile: "loke-mun-kwong.jpg", reportsTo: "Mr Ng Chad-Son", contact: "", displayOrder: 3, show: true },
    { scopeType: "DSTA", scopeName: "CE Office", name: "Ms Gayle Chan", role: "Deputy Chief Executive (Information)", photoFile: "gayle-chan.jpg", reportsTo: "Mr Ng Chad-Son", contact: "", displayOrder: 4, show: true },
    { scopeType: "DSTA", scopeName: "CE Office", name: "Mr Mui Whye Kee", role: "Group Technology Officer", photoFile: "mui-whye-kee.jpg", reportsTo: "Mr Ng Chad-Son", contact: "", displayOrder: 5, show: true },
    { scopeType: "DH", scopeName: "Digital Hub", name: "Mr Reman Chim", role: "Director, Digital Hub", photoFile: "reman-chim.jpg", reportsTo: "Mr Ng Chad-Son", contact: "", displayOrder: 1, show: true },
    { scopeType: "DH", scopeName: "Digital Hub", name: "Puan Xue Peng", role: "Assistant Director (Planning & Control)", photoFile: "puan-xue-peng.jpg", reportsTo: "Mr Reman Chim", contact: "", displayOrder: 4, show: true },
    { scopeType: "DH", scopeName: "Digital Hub", name: "Lily Koh Chai Tin", role: "Secretary", photoFile: "lily-koh-chai-tin.png", reportsTo: "Mr Reman Chim", contact: "", displayOrder: 2, show: true },
    { scopeType: "DH", scopeName: "Digital Hub", name: "Lee Ai Ling", role: "Assistant Director, HR", photoFile: "lee-ai-ling.png", reportsTo: "Mr Reman Chim", contact: "", displayOrder: 3, show: true },
    { scopeType: "Cluster", scopeName: "AI", name: "Akash Philip", role: "Deputy Director (AI Development)", photoFile: "akash-philip.png", reportsTo: "Mr Reman Chim", contact: "", displayOrder: 1, show: true },
    { scopeType: "Cluster", scopeName: "Cloud & Platform Engineering (CAPE)", name: "Koh Jin Hou", role: "Director (Enterprise Cloud Platform Services)", photoFile: "koh-jin-hou.png", reportsTo: "Mr Reman Chim", contact: "", displayOrder: 1, show: true },
    { scopeType: "Cluster", scopeName: "Digital Engineering (DE)", name: "Chung Wai Kong", role: "Director (Digital Engineering)", photoFile: "", reportsTo: "Mr Reman Chim", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "C3", name: "Lim Ching Wu Leslie", role: "Head C3 AI Solutions", photoFile: "", reportsTo: "Akash Philip", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "AI Engineering", name: "Tan Kah Siong", role: "Head Engineering (AI Engineering)", photoFile: "", reportsTo: "Akash Philip", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "Visual", name: "Ong Jun Kai", role: "Head Visual AI Solutions", photoFile: "", reportsTo: "Akash Philip", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "M&S", name: "Lim Chee Hong", role: "Head Engineering (Modelling & Simulation)", photoFile: "", reportsTo: "Chung Wai Kong", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "M&S", name: "Tan Chong Wee", role: "Head Experimentation", photoFile: "", reportsTo: "Chung Wai Kong", contact: "", displayOrder: 2, show: true },
    { scopeType: "Sub-cluster", scopeName: "Software Engineering", name: "Teo Chong Lai", role: "Head Engineering (Software Engineering)", photoFile: "", reportsTo: "Chung Wai Kong", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "DI&UX", name: "Alvin Lo", role: "Head, Design Innovation & UX", photoFile: "alvin-lo.png", reportsTo: "Chung Wai Kong", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "DI&UX", name: "Goh Jun Rui", role: "Chapter Lead", photoFile: "", reportsTo: "Alvin Lo", contact: "", displayOrder: 2, show: true },
    { scopeType: "Sub-cluster", scopeName: "DI&UX", name: "Brenda Chan", role: "Chapter Lead", photoFile: "", reportsTo: "Alvin Lo", contact: "", displayOrder: 3, show: true },
    { scopeType: "Sub-cluster", scopeName: "DI&UX", name: "Eddie Yap", role: "Chapter Lead", photoFile: "", reportsTo: "Alvin Lo", contact: "", displayOrder: 4, show: true },
    { scopeType: "Sub-cluster", scopeName: "DevSecOps", name: "Tan Si Ru", role: "Head Engineering (DevSecOps Platform Services)", photoFile: "", reportsTo: "Koh Jin Hou", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "App Platform Service", name: "Ng Boon Wee", role: "Head Engineering (Application Platform Services)", photoFile: "app-platform-service-lead.png", reportsTo: "Koh Jin Hou", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "Platform Enablement Team", name: "Cindy Seah", role: "Head Platform Enablement", photoFile: "", reportsTo: "Koh Jin Hou", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "Ops Cloud Platform Services", name: "Lim Dawei", role: "Sub-cluster Lead", photoFile: "", reportsTo: "Koh Jin Hou", contact: "", displayOrder: 1, show: true },
    { scopeType: "Sub-cluster", scopeName: "SX", name: "Huang Yiwen", role: "Programme Director", photoFile: "", reportsTo: "Koh Jin Hou", contact: "", displayOrder: 1, show: true },
  ],
};

const defaultCommunityPhotos: CommunityPhoto[] = [
  { file: "team-bonding.jpg", category: "Welfare activity", title: "Making time to connect", meta: "Team bonding / Recent activity", alt: "Colleagues gathered at a team bonding activity", featured: true },
  { file: "recognition.jpg", category: "Recognition", title: "Celebrating our colleagues", alt: "Colleagues celebrating a recent recognition" },
  { file: "festive-gathering.jpg", category: "Together", title: "Festive gathering", alt: "Large group of colleagues at a festive gathering" },
  { file: "lion-dance.jpg", category: "Culture", title: "A spirited celebration", alt: "Colleagues with a lion dance costume" },
  { file: "costume-social.jpg", category: "Community", title: "Bringing the fun", alt: "Colleagues in costumes at a social activity" },
  { file: "welfare-activity.jpg", category: "Team moments", title: "Building together", alt: "Colleagues enjoying a tabletop team activity" },
];

const procurementSteps = [
  ["01", "Define the requirement", "Confirm the business need, scope, budget owner and required delivery date."],
  ["02", "Select the route", "Use thresholds and risk to determine quotation, tender or approved-source requirements."],
  ["03", "Prepare documents", "Complete the request, specifications, evaluation criteria and conflict declarations."],
  ["04", "Obtain approvals", "Secure financial, commercial and delegated-authority endorsements before sourcing."],
  ["05", "Source & evaluate", "Issue the request, record clarifications and evaluate responses consistently."],
  ["06", "Award & notify", "Complete the recommendation, approvals and supplier notifications."],
  ["07", "Manage delivery", "Create the purchase order or contract and monitor performance and changes."],
  ["08", "Receive & close", "Confirm acceptance, process payment and retain the complete procurement record."],
];

type PaaBand = "upTo600" | "upTo1m";
type PaaGroup = "CAPE" | "AI" | "DE";
type PaaContact = { primary: string; backup: string };
type PaaMapping = {
  group: PaaGroup;
  cluster: string;
  bands: Record<PaaBand, { es: PaaContact; gebiz: PaaContact }>;
};
type AcceptanceOfficer = { name: string; role: string; status: string; notes?: string };

declare global {
  interface Window {
    DIGITAL_HUB_PAA_DIRECTORY?: PaaMapping[];
    DIGITAL_HUB_PROCUREMENT_LINKS?: { pcfaList?: string };
    DIGITAL_HUB_FOLDER_DIRECTORY?: HubFolder[];
    DIGITAL_HUB_GALLERY?: CommunityPhoto[];
    DIGITAL_HUB_TOOL_LINKS?: { trainingPlanner?: string; semProgressAdvisor?: string; headcountPlanner?: string };
    DIGITAL_HUB_INITIAL_AREA?: Area;
    _spPageContextInfo?: { webAbsoluteUrl?: string };
  }
}

async function sharePointRequestDigest(webUrl: string) {
  const existing = document.querySelector<HTMLInputElement>("#__REQUESTDIGEST")?.value;
  if (existing) return existing;
  const response = await fetch(`${webUrl}/_api/contextinfo`, { method: "POST", headers: { Accept: "application/json;odata=verbose" }, credentials: "same-origin" });
  if (!response.ok) throw new Error(`Could not obtain SharePoint permission token (${response.status})`);
  const payload = await response.json();
  return payload?.d?.GetContextWebInformation?.FormDigestValue || payload?.FormDigestValue || "";
}

async function publishMovementWorkbook(buffer: ArrayBuffer) {
  if (window.location.protocol === "file:") throw new Error("Open the page from SharePoint to publish for everyone.");
  const webUrl = window._spPageContextInfo?.webAbsoluteUrl?.replace(/\/$/, "");
  if (!webUrl) throw new Error("SharePoint site details were not available. Open the ASPX page from the SharePoint site.");
  const pageFolder = decodeURIComponent(window.location.pathname.slice(0, window.location.pathname.lastIndexOf("/")));
  const targetFolder = `${pageFolder}/data`.replace(/'/g, "''");
  const digest = await sharePointRequestDigest(webUrl);
  const endpoint = `${webUrl}/_api/web/GetFolderByServerRelativeUrl('${targetFolder}')/Files/add(url='staff-movement.xlsx',overwrite=true)`;
  const response = await fetch(endpoint, { method: "POST", credentials: "same-origin", headers: { Accept: "application/json;odata=nometadata", "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "X-RequestDigest": digest }, body: buffer });
  if (!response.ok) {
    let detail = "";
    try { detail = (await response.json())?.error?.message?.value || ""; } catch (_) { /* Use the HTTP status below. */ }
    throw new Error(detail || `SharePoint rejected the update (${response.status}). Check that you have edit permission to the data folder.`);
  }
}

const fallbackFolders: HubFolder[] = [
  { category: "Operations", name: "Procurement", description: "PR, PO, quotations, approvals and purchasing records.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "Procurement Operations" },
  { category: "Operations", name: "Security clearance", description: "Clearance applications, supporting records and approved guidance.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "Security team" },
  { category: "Operations", name: "PMT & quality", description: "QMS, PQRL, quality plans, reviews and project assurance records.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "PMT / Quality" },
  { category: "People & learning", name: "Training & SEM", description: "Training information, SEM references and development resources.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "Training team" },
  { category: "People & learning", name: "Staff movement", description: "Staff movement information and related team records.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "People team" },
  { category: "Community", name: "Welfare & events", description: "Activity materials, event records and team photographs.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "Welfare team" },
  { category: "Community", name: "Promotions & recognition", description: "Promotion, recognition and celebration materials.", url: "PASTE_SHAREPOINT_FOLDER_URL_HERE", owner: "Digital Hub" },
];

// Used only if the editable data/paa-directory.js file cannot be loaded.
const fallbackPaaMappings: PaaMapping[] = [
  {
    group: "AI",
    cluster: "C3-AI",
    bands: {
      upTo600: {
        es: { primary: "ES PAA 1", backup: "ES PAA 2" },
        gebiz: { primary: "GeBIZ PAA 1", backup: "GeBIZ PAA 2" },
      },
      upTo1m: {
        es: { primary: "ES PAA 3", backup: "ES PAA 4" },
        gebiz: { primary: "GeBIZ PAA 3", backup: "GeBIZ PAA 4" },
      },
    },
  },
];

const paaGroups: PaaGroup[] = ["CAPE", "AI", "DE"];
function normalisePaaGroup(value: string | undefined, cluster: string): PaaGroup {
  const group = value?.trim().toUpperCase();
  if (group === "CAPE" || group === "AI" || group === "DE") return group;
  const clusterName = cluster.toUpperCase();
  if (clusterName.includes("AI")) return "AI";
  if (clusterName.includes("DE")) return "DE";
  return "CAPE";
}

const fallbackAcceptanceOfficers: AcceptanceOfficer[] = [
  { name: "Tracie", role: "Acceptance Officer (AcO)", status: "Active", notes: "Authorised to perform goods/service receipt" },
  { name: "Jessie", role: "Acceptance Officer (AcO)", status: "Active", notes: "Authorised to perform goods/service receipt" },
];

function parsePaaWorkbook(buffer: ArrayBuffer): PaaMapping[] {
  const archive = unzipSync(new Uint8Array(buffer));
  const xmlElements = (root: Document | Element, name: string) => Array.from(root.getElementsByTagNameNS("*", name));
  const readXml = (path: string) => {
    const file = archive[path];
    if (!file) throw new Error(`Missing ${path}`);
    return new DOMParser().parseFromString(strFromU8(file), "application/xml");
  };
  const workbookXml = readXml("xl/workbook.xml");
  const sheets = xmlElements(workbookXml, "sheet");
  const directorySheet = sheets.find((sheet) => sheet.getAttribute("name")?.trim().toLowerCase() === "paa directory") ?? sheets[0];
  if (!directorySheet) throw new Error("No worksheet found");
  const relationshipId = directorySheet.getAttribute("r:id") ?? directorySheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const relationshipsXml = readXml("xl/_rels/workbook.xml.rels");
  const relationship = xmlElements(relationshipsXml, "Relationship").find((item) => item.getAttribute("Id") === relationshipId);
  const target = relationship?.getAttribute("Target") ?? "worksheets/sheet1.xml";
  const worksheetPath = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
  const worksheetXml = readXml(worksheetPath);
  const sharedStringsFile = archive["xl/sharedStrings.xml"];
  const sharedStrings = sharedStringsFile
    ? xmlElements(new DOMParser().parseFromString(strFromU8(sharedStringsFile), "application/xml"), "si").map((item) => item.textContent ?? "")
    : [];
  const columnIndex = (reference: string) => reference.replace(/[^A-Z]/gi, "").toUpperCase().split("").reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  const rows = xmlElements(worksheetXml, "row").map((row) => {
    const values: string[] = [];
    xmlElements(row, "c").forEach((cell) => {
      const type = cell.getAttribute("t");
      const raw = xmlElements(cell, "v")[0]?.textContent ?? "";
      const value = type === "s" ? sharedStrings[Number(raw)] ?? "" : type === "inlineStr" ? xmlElements(cell, "is")[0]?.textContent ?? "" : raw;
      values[columnIndex(cell.getAttribute("r") ?? "A1")] = value.trim();
    });
    return values;
  });
  const headerIndex = rows.findIndex((row) => row.map((value) => value?.toLowerCase()).includes("cluster") && row.map((value) => value?.toLowerCase()).includes("primary paa"));
  if (headerIndex < 0) throw new Error("Required headings were not found");
  const headers = rows[headerIndex].map((value) => value?.toLowerCase());
  const indexOf = (name: string) => headers.indexOf(name);
  const grouped = new Map<string, PaaMapping>();
  rows.slice(headerIndex + 1).forEach((row) => {
    const cluster = row[indexOf("cluster")]?.trim();
    const group = normalisePaaGroup(indexOf("group") >= 0 ? row[indexOf("group")] : undefined, cluster ?? "");
    const bandName = row[indexOf("value band")]?.trim().toLowerCase();
    const systemName = row[indexOf("system")]?.trim().toLowerCase();
    const primary = row[indexOf("primary paa")]?.trim();
    const backup = row[indexOf("backup paa")]?.trim();
    if (!cluster || !bandName || !systemName || !primary || !backup) return;
    const band: PaaBand = bandName.includes("above") ? "upTo1m" : "upTo600";
    const system: "es" | "gebiz" = systemName.includes("gebiz") ? "gebiz" : "es";
    if (!grouped.has(cluster)) {
      grouped.set(cluster, {
        group,
        cluster,
        bands: {
          upTo600: { es: { primary: "", backup: "" }, gebiz: { primary: "", backup: "" } },
          upTo1m: { es: { primary: "", backup: "" }, gebiz: { primary: "", backup: "" } },
        },
      });
    }
    grouped.get(cluster)!.bands[band][system] = { primary, backup };
  });
  const mappings = Array.from(grouped.values());
  if (!mappings.length) throw new Error("No complete PAA rows were found");
  return mappings;
}

function parseAcceptanceOfficersWorkbook(buffer: ArrayBuffer): AcceptanceOfficer[] {
  const archive = unzipSync(new Uint8Array(buffer));
  const readXml = (path: string) => {
    const file = archive[path];
    if (!file) throw new Error(`Missing ${path}`);
    return new DOMParser().parseFromString(strFromU8(file), "application/xml");
  };
  const workbookXml = readXml("xl/workbook.xml");
  const sheets = Array.from(workbookXml.getElementsByTagName("sheet"));
  const officerSheet = sheets.find((sheet) => sheet.getAttribute("name")?.trim().toLowerCase() === "acceptance officers") ?? sheets[0];
  if (!officerSheet) throw new Error("No worksheet found");
  const relationshipId = officerSheet.getAttribute("r:id") ?? officerSheet.getAttributeNS("http://schemas.openxmlformats.org/officeDocument/2006/relationships", "id");
  const relationshipsXml = readXml("xl/_rels/workbook.xml.rels");
  const relationship = Array.from(relationshipsXml.getElementsByTagName("Relationship")).find((item) => item.getAttribute("Id") === relationshipId);
  const target = relationship?.getAttribute("Target") ?? "worksheets/sheet1.xml";
  const worksheetPath = target.startsWith("/") ? target.slice(1) : target.startsWith("xl/") ? target : `xl/${target}`;
  const worksheetXml = readXml(worksheetPath);
  const sharedStringsFile = archive["xl/sharedStrings.xml"];
  const sharedStrings = sharedStringsFile
    ? Array.from(new DOMParser().parseFromString(strFromU8(sharedStringsFile), "application/xml").getElementsByTagName("si")).map((item) => item.textContent ?? "")
    : [];
  const columnIndex = (reference: string) => reference.replace(/[^A-Z]/gi, "").toUpperCase().split("").reduce((total, letter) => total * 26 + letter.charCodeAt(0) - 64, 0) - 1;
  const rows = Array.from(worksheetXml.getElementsByTagName("row")).map((row) => {
    const values: string[] = [];
    Array.from(row.getElementsByTagName("c")).forEach((cell) => {
      const type = cell.getAttribute("t");
      const raw = cell.getElementsByTagName("v")[0]?.textContent ?? "";
      const value = type === "s" ? sharedStrings[Number(raw)] ?? "" : type === "inlineStr" ? cell.getElementsByTagName("is")[0]?.textContent ?? "" : raw;
      values[columnIndex(cell.getAttribute("r") ?? "A1")] = value.trim();
    });
    return values;
  });
  const headerIndex = rows.findIndex((row) => row.map((value) => value?.toLowerCase()).includes("name") && row.map((value) => value?.toLowerCase()).includes("status"));
  if (headerIndex < 0) throw new Error("Required headings were not found");
  const headers = rows[headerIndex].map((value) => value?.toLowerCase());
  const indexOf = (name: string) => headers.indexOf(name);
  const officers = rows.slice(headerIndex + 1).map((row) => ({
    name: row[indexOf("name")]?.trim() ?? "",
    role: row[indexOf("role")]?.trim() || "Acceptance Officer (AcO)",
    status: row[indexOf("status")]?.trim() || "Active",
    notes: row[indexOf("notes")]?.trim() || undefined,
  })).filter((officer) => officer.name);
  if (!officers.length) throw new Error("No Acceptance Officers were found");
  return officers;
}

function Header({ active, setActive, theme, toggleTheme }: { active: Area; setActive: (area: Area) => void; theme: "light" | "dark"; toggleTheme: () => void }) {
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <>
      <header className="site-header">
        <div className="header-bar">
          <button className="brand" onClick={() => setActive("home")} aria-label="Digital Hub home">
            <span className="brand-mark" aria-hidden="true"><img src="assets/mascots/digital-hub-monkey-icon.png" alt="" /></span>
            <span><strong>Digital Hub</strong><small>Your guide to getting things done</small></span>
          </button>
          <div className="header-actions">
            <button className="theme-button" type="button" role="switch" aria-checked={theme === "dark"} onClick={toggleTheme} aria-label={theme === "dark" ? "Use light theme" : "Use dark theme"} title={theme === "dark" ? "Use light theme" : "Use dark theme"}>
              <svg className="theme-icon theme-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.42-1.42M17.66 6.34l1.41-1.41"/></svg>
              <svg className="theme-icon theme-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z"/></svg>
              <strong className="theme-label">{theme === "dark" ? "Dark theme" : "Light theme"}</strong>
              <span className="theme-switch" aria-hidden="true"><span></span></span>
            </button>
            <button className="icon-button" onClick={() => setActive("onboarding")} aria-label="Open Getting Started help"><span className="help-icon" aria-hidden="true"></span></button>
            <button className="menu-button" onClick={() => setMenuOpen(!menuOpen)} aria-expanded={menuOpen}>Menu</button>
          </div>
        </div>
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Primary navigation">
          <div className="nav-inner">
            <button className={active === "home" ? "active" : ""} onClick={() => { setActive("home"); setMenuOpen(false); }}>Home</button>
            <button className={active === "onboarding" ? "active" : ""} onClick={() => { setActive("onboarding"); setMenuOpen(false); }}>Getting Started</button>
            <button className={active === "folders" ? "active" : ""} onClick={() => { setActive("folders"); setMenuOpen(false); }}>Folders</button>
            <button className={active === "movement" ? "active" : ""} onClick={() => { setActive("movement"); setMenuOpen(false); }}>Staff Movement</button>
            <button className={active === "training" ? "active" : ""} onClick={() => { setActive("training"); setMenuOpen(false); }}>Training</button>
            <button className={active === "procurement" ? "active" : ""} onClick={() => { setActive("procurement"); setMenuOpen(false); }}>Procurement</button>
            <button className={active === "security" ? "active" : ""} onClick={() => { setActive("security"); setMenuOpen(false); }}>Security clearance</button>
            <button className={active === "quality" ? "active" : ""} onClick={() => { setActive("quality"); setMenuOpen(false); }}>PMT &amp; quality</button>
            <button className={active === "tools" ? "active" : ""} onClick={() => { setActive("tools"); setMenuOpen(false); }}>Tools & systems</button>
          </div>
        </nav>
      </header>
    </>
  );
}

function Home({ setActive }: { setActive: (area: Area) => void }) {
  const communityReelRef = useRef<HTMLDivElement>(null);
  const [communityReelActive, setCommunityReelActive] = useState(false);
  const [openCommunityPhoto, setOpenCommunityPhoto] = useState<number | null>(null);
  const [communityPhotos] = useState<CommunityPhoto[]>(() => {
    if (typeof window !== "undefined" && Array.isArray(window.DIGITAL_HUB_GALLERY) && window.DIGITAL_HUB_GALLERY.length) {
      return window.DIGITAL_HUB_GALLERY;
    }
    return defaultCommunityPhotos;
  });
  const mainTasks: Array<{ area: Area; icon: HubIconName; prompt: string; title: string; description: string; featured?: boolean }> = [
    { area: "onboarding", icon: "document", prompt: "I am new to Digital Hub", title: "Get settled in", description: "Start with your first-week essentials, find your team and understand where Digital Hub fits.", featured: true },
    { area: "procurement", icon: "procurement", prompt: "I need to buy something", title: "Plan a purchase", description: "Check the right procurement route, prepare the PR and find the correct PAA." },
    { area: "training", icon: "training", prompt: "I want to learn or progress", title: "Training and SEM", description: "Apply for training, understand approvals and check your SEM progress." },
    { area: "security", icon: "security", prompt: "I need the right clearance", title: "Security clearance", description: "Understand what to prepare and where the official security guidance sits." },
    { area: "quality", icon: "quality", prompt: "I am managing a project", title: "PMT and quality", description: "Find QMS, PQRL, project review and assurance guidance." },
    { area: "folders", icon: "document", prompt: "I am looking for a file", title: "Team folders", description: "Go directly to the appropriate SharePoint document location." },
  ];
  useEffect(() => {
    const reel = communityReelRef.current;
    if (!reel) return;
    if (!("IntersectionObserver" in window)) { setCommunityReelActive(true); return; }
    const observer = new IntersectionObserver(([entry]) => setCommunityReelActive(entry.isIntersecting), { rootMargin: "120px 0px" });
    observer.observe(reel);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (openCommunityPhoto === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenCommunityPhoto(null);
      if (event.key === "ArrowLeft") setOpenCommunityPhoto((current) => current === null ? null : (current - 1 + communityPhotos.length) % communityPhotos.length);
      if (event.key === "ArrowRight") setOpenCommunityPhoto((current) => current === null ? null : (current + 1) % communityPhotos.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [openCommunityPhoto, communityPhotos.length]);

  return (
    <main className="home-page">
      <section className="page-hero home-hero">
        <div className="content-shell">
          <p className="breadcrumb">Digital Hub <span>/</span> Home</p>
          <p className="eyebrow light">Your starting point</p>
          <h1>Get to the right place, quickly.</h1>
          <p>Choose what you need help with. We will show the key steps and point you to the official system or source.</p>
          <aside className="home-hero-mascot" aria-label="Digital Hub mascot">
          <img src="assets/mascots/monkey-welcome.jpg" width="720" height="720" fetchPriority="high" decoding="async" alt="Friendly Digital Hub monkey waving with a laptop" />
          </aside>
        </div>
      </section>

      <div className="content-shell home-content home-decision-page">
        <section className="home-task-section" aria-labelledby="home-task-title">
          <div className="section-heading"><div><p className="eyebrow">Common needs</p><h2 id="home-task-title">What do you need help with?</h2><p>Choose the closest option. You do not need to know which process or team owns it.</p></div></div>
          <div className="home-task-grid">
            {mainTasks.map((task) => <button className={`home-task-card ${task.featured ? "featured" : ""}`} key={task.area} onClick={() => setActive(task.area)}><span className="home-task-icon"><HubIcon name={task.icon} /></span><span className="home-task-copy"><small>{task.prompt}</small><strong>{task.title}</strong><p>{task.description}</p></span><span className="arrow-icon" aria-hidden="true"></span></button>)}
          </div>
        </section>

        <nav className="home-secondary-actions" aria-label="Other useful destinations">
          <button onClick={() => setActive("movement")}><span><small>Planning ahead</small><strong>See who is around</strong></span><i className="arrow-icon" aria-hidden="true"></i></button>
          <button onClick={() => setActive("tools")}><span><small>For administrators</small><strong>Open tools and systems</strong></span><i className="arrow-icon" aria-hidden="true"></i></button>
        </nav>

        <section className="community-section home-community-section">
          <div className="section-heading row"><div><p className="eyebrow">Life at the Hub</p><h2>People and moments from Digital Hub</h2><p>Activities, engagements and celebrations from across the community.</p></div></div>
          <div ref={communityReelRef} className={`community-reel ${communityReelActive ? "is-active" : ""}`} role="region" aria-label="Digital Hub community photos. Animation pauses when focused or hovered." tabIndex={0}>
            <div className="community-reel-track">
              {[0, 1].map((copy) => <div className="community-reel-set" aria-hidden={copy === 1 ? true : undefined} key={copy}>{communityPhotos.map((photo, index) => <figure className={photo.featured || (!communityPhotos.some((item) => item.featured) && index === 0) ? "community-latest" : ""} key={`${copy}-${photo.file}-${index}`}><button type="button" onClick={() => setOpenCommunityPhoto(index)} tabIndex={copy === 1 ? -1 : 0} aria-label={`Open larger photo: ${photo.title}`}><img src={`assets/community/${photo.file}`} loading="lazy" decoding="async" alt={copy === 0 ? photo.alt : ""} /><figcaption><span>{photo.category}</span><strong>{photo.title}</strong>{photo.meta && <small>{photo.meta}</small>}</figcaption></button></figure>)}</div>)}
            </div>
          </div>
        </section>

        {openCommunityPhoto !== null && communityPhotos[openCommunityPhoto] && (
          <div className="community-lightbox" role="dialog" aria-modal="true" aria-label={communityPhotos[openCommunityPhoto].title} onMouseDown={(event) => { if (event.target === event.currentTarget) setOpenCommunityPhoto(null); }}>
            <div className="community-lightbox-card">
              <button className="community-lightbox-close" type="button" onClick={() => setOpenCommunityPhoto(null)} aria-label="Close photo"><span aria-hidden="true">×</span></button>
              <img src={`assets/community/${communityPhotos[openCommunityPhoto].file}`} alt={communityPhotos[openCommunityPhoto].alt} decoding="async" />
              <div className="community-lightbox-caption"><span>{communityPhotos[openCommunityPhoto].category}</span><strong>{communityPhotos[openCommunityPhoto].title}</strong>{communityPhotos[openCommunityPhoto].meta && <small>{communityPhotos[openCommunityPhoto].meta}</small>}</div>
              {communityPhotos.length > 1 && <><button className="community-lightbox-nav previous" type="button" onClick={() => setOpenCommunityPhoto((openCommunityPhoto - 1 + communityPhotos.length) % communityPhotos.length)} aria-label="Previous photo"><span className="chevron-icon" aria-hidden="true"></span></button><button className="community-lightbox-nav next" type="button" onClick={() => setOpenCommunityPhoto((openCommunityPhoto + 1) % communityPhotos.length)} aria-label="Next photo"><span className="chevron-icon" aria-hidden="true"></span></button></>}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

const onboardingStages = [
  {
    label: "First steps",
    title: "Settle into Digital Hub",
    description: "Confirm the people, team and personal details you need for a smooth start.",
    items: ["Meet your supervisor and onboarding buddy", "Confirm your cluster, sub-cluster and immediate team", "Complete your personal and payroll details"],
  },
  {
    label: "Workplace & IT",
    title: "Get your tools working",
    description: "Set up only the workplace systems and access that your role requires.",
    items: ["Check your eHabitat laptop and main account", "Confirm whether you need OSN or other project access", "Know where to request IT help"],
  },
  {
    label: "Security",
    title: "Work safely and securely",
    description: "Confirm your clearance and obtain approval before using restricted devices, transfers or content.",
    items: ["Lock your computer and secure classified documents whenever you step away", "Double-lock your pedestal or secure cabinet, including during short breaks", "Do not connect unauthorised USB or USB-C devices to eHabitat"],
  },
  {
    label: "Benefits",
    title: "Use your staff services",
    description: "Know where to submit common leave and claims, and where wellbeing services are available.",
    items: ["Know where to apply for leave", "Know where to submit the claims relevant to you", "Explore available wellbeing and employee services"],
  },
  {
    label: "Get help",
    title: "Ask the right people",
    description: "Use the responsible team or official helpdesk when you need support.",
    items: ["Use itSMC or Service@Pitstop for IT help", "Know the security and facilities hotlines", "Ask your supervisor, buddy or administrator for local guidance"],
  },
];

const onboardingSections = [
  {
    id: "start",
    label: "First Steps",
    eyebrow: "Your first few days",
    title: "Set up the essentials",
    intro: "The few things worth sorting out in your first days.",
    groups: [
      { title: "Know your team and support", items: ["Confirm your cluster, sub-cluster and immediate team.", "Meet your supervisor and onboarding buddy, and agree how often to check in."] },
      { title: "Join team communications", items: ["Ask to join the DH Telegram group.", "Use eHabitat for official work communication."] },
      { title: "Office basics", items: ["DTTA and Annex connect at Levels 1, 2, 3 and 12.", "The canteen is on Level 1. Use the Level 2 gantry to reach nearby food centres outside."] },
      { title: "What to wear", items: ["Casual attire is generally fine for a normal workday. T-shirts are acceptable when there is no official meeting or event that requires formal or business attire.", "Dress appropriately for the people you are meeting and maintain a neat, professional image with internal and external stakeholders.", "Avoid caps indoors, stained or damaged clothing, sleeveless tops, shorts or mini-skirts, and unsuitable open-toed or sockless footwear."] },
      { title: "Update your particulars", items: ["Check your contact, next-of-kin and bank details in eWorkplace.", "Make sure salary and claims use the correct bank account."] },
      { title: "Understand your first salary", items: ["Salary is paid on the 15th of each month.", "Depending on payroll processing, a new hire may receive the first salary in the following month."] },
    ],
  },
  {
    id: "workplace",
    label: "Workplace & IT",
    eyebrow: "Accounts, equipment and support",
    title: "Get your workplace ready",
    intro: "Use the sections below depending on what you need. You do not have to complete every item, and project-specific needs should be confirmed with your supervisor.",
    groups: [
      { title: "Your eHabitat laptop", items: ["Check that your main account and required applications work.", "Add the appropriate eHabitat printer through Windows printer settings."] },
      { title: "Outlook and meeting rooms", items: ["Use Outlook to find colleagues and contact numbers, book meeting rooms, recall messages and archive email when needed."] },
      { title: "OSN access", items: ["Ask your supervisor whether your work needs an OSN PC. Shared OSN PCs are commonly used for time logging and communication with MINDEF or DSO counterparts.", "If you need to receive large shared files, email the CMS Helpdesk from an OSN computer to request an eSILK account."] },
      { title: "Get IT help", items: ["Use the itSMC Service Portal for accounts, approved software and other IT requests, or call 6819 3388.", "For face-to-face technical help, take a GatherQ queue number on Mobi for the Level 2 Service@Pitstop counter."] },
      { title: "Time logging", items: ["Ask your supervisor whether your project requires weekly time logging and which project or task codes to use."] },
      { title: "References and reports", items: ["Use the DSTA Information Resource Centre for approved databases, e-books, standards and periodicals.", "Follow the official report-writing guidance when preparing DSTA reports."] },
    ],
  },
  {
    id: "security",
    label: "Security",
    eyebrow: "Access and safe working",
    title: "Confirm security needs early",
    intro: "Security also includes simple everyday habits. Secure your desk whenever you step away, and confirm project clearance needs with your supervisor and/or project manager.",
    groups: [
      { title: "Before leaving your desk", items: ["Lock your computer whenever you step away, even for a short break.", "Clear official documents and sensitive working materials from your desk when they are not in use.", "Before leaving for the day, double-lock your pedestal and take the keys with you."] },
      { title: "Classified documents", items: ["Safekeep classified documents and never leave them unattended on your desk.", "Store classified documents in the approved secure cabinet or storage provided for their classification.", "Always lock the secure cabinet when you step away, including during short breaks."] },
      { title: "USB and USB-C devices", items: ["Do not connect unauthorised USB, USB-C storage or other removable devices to your eHabitat computer.", "Use only approved devices and authorised transfer methods required for your work.", "If unsure whether a device is approved, do not connect it and check with the appropriate IT or Security team."] },
      { title: "Project clearance", items: ["Ask your supervisor and/or project manager which clearance your work requires and start the application early."] },
      { title: "Camera phones", items: ["Apply for camera-phone authorisation before bringing a camera-enabled phone into the work compound."] },
      { title: "File transfer", items: ["Apply for Flashguard Keypress only when authorised file transfer is required for your work.", "Follow the current Cybersecurity Flashguard usage guidance."] },
      { title: "Equipment at MINDEF", items: ["Obtain an e-Letter of Authorisation before bringing a laptop or other equipment into MINDEF compounds."] },
      { title: "Visitors and parking", items: ["Use the Visitor Management System on Mobi for visitor clearance; some venues and zones need additional director approval.", "Send visitor and vehicle details to the DSTA Security Command Centre two to three days before the meeting.", "Parking is limited and cannot be guaranteed, so brief visitors accordingly."] },
      { title: "Publishing content", items: ["Official content may require written approval and DSTA Security clearance before publication.", "For personal publications or external activities, check the relevant HR, Information and Security guidance.", "When unsure, seek clearance before sharing."] },
    ],
  },
  {
    id: "benefits",
    label: "Benefits & claims",
    eyebrow: "Common staff services",
    title: "Know where staff benefits sit",
    intro: "Most leave, benefit and claim services are available from eWorkplace under Leave, Benefits and Welfare or Pay and Claims.",
    groups: [
      { title: "Apply for leave", items: ["Submit leave through the eWorkplace leave service and check the applicable leave guidance."] },
      { title: "Medical and other claims", items: ["Use the Integrated Claims System for eligible medical, childcare and telecommunications claims."] },
      { title: "Transport claims", items: ["Use your dsta.mobi account for eligible transport claims and check the governing directive before submitting."] },
      { title: "Health and wellbeing", items: ["Health screening and confidential counselling services are available under the applicable staff welfare arrangements.", "The DSTA gym is at DIC Annex Level 12; check current rules and operating hours before use."] },
      { title: "Recreation passes", items: ["Book available corporate recreation passes through dsta.mobi and check the latest eligibility and booking guidance."] },
      { title: "Employee Services", items: ["Employee Services assists with OSN-card collection, password resets and replacement lanyards.", "Take a GatherQ number for the Level 2 Service@Pitstop counter when in-office help is needed.", "For carpark questions, call Employee Services Centre on 6819 2222 and check the official carpark guidance."] },
    ],
  },
  {
    id: "help",
    label: "Who can help",
    eyebrow: "Useful contacts",
    title: "Know where to ask",
    intro: "Use the official helpdesk or responsible team instead of guessing when access, safety or policy is involved.",
    groups: [
      { title: "IT requests", items: ["Use the itSMC Service Portal or call 6819 3388.", "Choose the appropriate service from the official catalogue so the request reaches the correct team."] },
      { title: "Face-to-face IT help", items: ["Use GatherQ on Mobi for technical assistance at Service@Pitstop."] },
      { title: "Security", items: ["Call the DSTA Security hotline on 6819 3366.", "For project clearance requirements, start with your supervisor and/or project manager."] },
      { title: "Facilities", items: ["Call the maintenance and fault-reporting hotline on 6819 5777."] },
      { title: "Your supervisor and buddy", items: ["Your supervisor handles role priorities, approvals and project-specific requirements.", "Your buddy helps with everyday questions and local team norms."] },
      { title: "P&C guidance", items: ["The P&C team can direct you to the correct administrative process and current contact."] },
    ],
  },
];

const onboardingOfficialLinks: Record<string, { title: string; description: string; url: string }[]> = {
  start: [
    { title: "New Hire Onboarding page", description: "Complete the official organisation-wide onboarding tasks.", url: "https://team.eworkplace.dsta.gov.sg/others/NHO/Wiki%20Library/home.aspx" },
    { title: "Update personal particulars", description: "Review personal, contact, next-of-kin and bank information.", url: "https://sapep.dsta.gov.sg/irj/portal/interop" },
    { title: "Dress code guide", description: "See the official Dress to Impress guidance and attire examples.", url: "https://eworkplace.dsta.gov.sg/dstavista/Documents/2010/Volume%20106%20Jun%202010.pdf#search=Attire%20mindef" },
  ],
  workplace: [
    { title: "itSMC Service Portal", description: "Request accounts, approved software and workplace IT services.", url: "https://itsmcportal.dsta.gov.sg/" },
    { title: "Meeting room guidance", description: "Learn how to find and book meeting rooms in Outlook.", url: "https://eworkplace.dsta.gov.sg/PolicyGuideline/Pages/Meeting-Room.aspx" },
    { title: "DSTA Mobi", description: "Use GatherQ, staff services and approved mobile-access services.", url: "https://app.dsta.mobi/" },
  ],
  security: [
    { title: "Camera-phone authorisation", description: "Apply before bringing a camera-enabled phone into the work compound.", url: "https://team.eworkplace.dsta.gov.sg/subentity/Security/Lists/Registration%20of%20Camera%20Equipped%20Mobile%20Phone/newform.aspx" },
    { title: "Apply for Flashguard Keypress", description: "Request authorised file-transfer access when required for work.", url: "https://itsmcportal.dsta.gov.sg/service-list/?id=26a8a77b-3c5e-e811-9497-00155d10c00a" },
    { title: "Flashguard usage guidance", description: "Read the current Cybersecurity implementation guidance.", url: "https://team.eworkplace.dsta.gov.sg/others/dstacyber/CybersecImplementationGuide/Flashguard.aspx" },
    { title: "My Letter of Authorisation requests", description: "Check existing equipment or laptop authorisation requests.", url: "https://team.eworkplace.dsta.gov.sg/subentity/Security/Pages/MyLOARequests.aspx" },
  ],
  benefits: [
    { title: "Apply for leave", description: "Open the official leave application service.", url: "https://eleave.dsta.gov.sg/eleave/home" },
    { title: "Submit a medical claim", description: "Open a new eligible medical claim in the claims system.", url: "https://iclaims.dsta.gov.sg/INTCLAIMS/claims/medical/new-medical-claim" },
    { title: "Corporate passes and discounts", description: "Check available recreation passes and current booking instructions.", url: "https://eworkplace.dsta.gov.sg/Pages/CorporatePasses.aspx" },
    { title: "DSTA Mobi", description: "Access eligible transport claims and other staff services.", url: "https://app.dsta.mobi/" },
  ],
  help: [
    { title: "itSMC Service Portal", description: "Raise IT requests or use hotline 6819 3388.", url: "https://itsmcportal.dsta.gov.sg/" },
    { title: "eWorkplace", description: "Access official policies, services and employee information.", url: "https://eworkplace.dsta.gov.sg/" },
    { title: "Office telephone guidance", description: "Find setup and usage guidance for office telephones.", url: "https://eworkplace.dsta.gov.sg/PolicyGuideline/Pages/Office-Telephone-.aspx" },
  ],
};

const onboardingContextLinkGroups: Record<string, Record<string, string[]>> = {
  start: {
    "What to wear": ["Dress code guide"],
    "Update your particulars": ["Update personal particulars"],
  },
  workplace: {
    "Outlook and meeting rooms": ["Meeting room guidance"],
    "Get IT help": ["itSMC Service Portal", "DSTA Mobi"],
  },
  security: {
    "Camera phones": ["Camera-phone authorisation"],
    "File transfer": ["Apply for Flashguard Keypress", "Flashguard usage guidance"],
    "Equipment at MINDEF": ["My Letter of Authorisation requests"],
  },
  benefits: {
    "Apply for leave": ["Apply for leave"],
    "Medical and other claims": ["Submit a medical claim"],
    "Transport claims": ["DSTA Mobi"],
    "Recreation passes": ["Corporate passes and discounts"],
  },
  help: {
    "IT requests": ["itSMC Service Portal"],
  },
};

function AttireGuide() {
  return <div className="attire-guide">
    <img src="assets/onboarding/attire-guide-v2.jpg" alt="Examples of everyday casual attire, meeting attire and clothing to avoid in the office" loading="lazy" decoding="async" />
    <div className="attire-guide-options">
      <article className="attire-everyday"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6" /></svg><div><strong>Everyday workday</strong><span>Clean T-shirt or blouse, neat trousers or jeans, and suitable shoes.</span></div></article>
      <article className="attire-meeting"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V8l8-5 8 5v12M8 20v-6h8v6M8 9h.01M12 9h.01M16 9h.01" /></svg><div><strong>Meeting or event</strong><span>Choose business or formal attire appropriate to the occasion.</span></div></article>
      <article className="attire-avoid"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19" /></svg><div><strong>Avoid in the office</strong><span>Caps indoors, damaged or stained clothing, sleeveless tops, shorts, mini-skirts and flip-flops.</span></div></article>
    </div>
    <p>Use your judgement and maintain a professional image with internal and external stakeholders.</p>
  </div>;
}

function FirstSalaryGuide() {
  return <div className="salary-guide">
    <div><strong>15th</strong><span>Salary payment date</span></div>
    <p>Your first salary may arrive the following month if payroll has already closed.</p>
  </div>;
}

function OfficeBasicsGuide() {
  const [mapOpen, setMapOpen] = useState(false);
  useEffect(() => {
    if (!mapOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") setMapOpen(false); };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [mapOpen]);
  return <div className="office-basics-guide">
    <button className="office-basics-map-button" type="button" onClick={() => setMapOpen(true)} aria-label="Open the DSTA lift system in a larger popup">
      <img className="lift-map-light" src="assets/onboarding/dsta-lift-system-light.svg" alt="DSTA lift system showing the lift banks serving DTTA and Annex" loading="lazy" decoding="async" />
      <img className="lift-map-dark" src="assets/onboarding/dsta-lift-system-dark.svg" alt="DSTA lift system showing the lift banks serving DTTA and Annex" loading="lazy" decoding="async" />
    </button>
    <div className="office-basics-notes"><span><strong>Moving between buildings</strong>DTTA and Annex connect at Levels 1, 2, 3 and 12.</span><span><strong>Food nearby</strong>The canteen is on Level 1. Use the Level 2 gantry to reach nearby food centres outside.</span></div>
    {mapOpen && <div className="lift-map-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setMapOpen(false); }}><section className="lift-map-modal" role="dialog" aria-modal="true" aria-labelledby="lift-map-title"><header><div><p className="eyebrow">Office basics</p><h3 id="lift-map-title">DSTA lift system</h3></div><button type="button" onClick={() => setMapOpen(false)} autoFocus>Close</button></header><div className="lift-map-modal-image"><img className="lift-map-light" src="assets/onboarding/dsta-lift-system-light.svg" alt="DSTA lift system showing the lift banks serving DTTA and Annex" /><img className="lift-map-dark" src="assets/onboarding/dsta-lift-system-dark.svg" alt="DSTA lift system showing the lift banks serving DTTA and Annex" /></div></section></div>}
  </div>;
}

function TelegramJoinGuide() {
  return <div className="telegram-join-guide">
    <img src="assets/onboarding/dh-telegram-qr.jpg" alt="QR code to join the Digital Hub Telegram chat" loading="lazy" decoding="async" />
    <div><strong>Scan to join the DH Telegram chat</strong><p>Use Telegram for team updates. Official work communication remains on eHabitat.</p></div>
  </div>;
}

function PersonCard({ person }: { person: OrgPerson }) {
  const [photoMissing, setPhotoMissing] = useState(false);
  const initials = person.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const badge = person.scopeType === "DH" && person.role.trim().toLowerCase() === "assistant director, hr" ? "HR Business Partner" : "";
  const roleClass = person.role.toLowerCase().includes("chapter lead") ? " chapter-lead-card" : person.role.toLowerCase().startsWith("head,") ? " team-head-card" : "";
  return <article className={`org-person-card${roleClass}`}>{person.photoFile && !photoMissing ? <img src={`assets/org-photos/${person.photoFile}`} alt="" onError={() => setPhotoMissing(true)} /> : <span aria-hidden="true">{initials || "DH"}</span>}<div><div className="org-person-heading"><strong>{person.name}</strong>{badge && <em className="org-person-badge">{badge}</em>}</div><small>{person.role}</small>{person.contact && <a href={person.contact.includes("@") ? `mailto:${person.contact}` : person.contact}>{person.contact}</a>}</div></article>;
}

function ClusterLeadCard({ cluster, lead, active, onSelect }: { cluster: OrgCluster; lead?: OrgPerson; active: boolean; onSelect: () => void }) {
  const [photoMissing, setPhotoMissing] = useState(false);
  const initials = lead?.name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join("").toUpperCase() || cluster.code;
  const shortName = cluster.name.replace(new RegExp(`\\s*\\(${cluster.code}\\)$`, "i"), "");
  return <button type="button" className={active ? "active" : ""} onClick={onSelect}>{lead?.photoFile && !photoMissing ? <img className="cluster-lead-avatar" src={`assets/org-photos/${lead.photoFile}`} alt="" onError={() => setPhotoMissing(true)} /> : <span className="cluster-lead-avatar cluster-lead-initials" aria-hidden="true">{initials}</span>}<span className="cluster-lead-copy"><small>{cluster.code}</small><strong>{shortName}</strong><span className="cluster-lead-name">{lead?.name || "Lead to be added"}</span>{lead?.role && <em>{lead.role}</em>}</span></button>;
}

function OrganisationMaintenance({ source, onImport }: { source: string; onImport?: (file?: File) => void }) {
  if (!onImport) return null;
  return <details className="directory-maintenance"><summary>Maintain this directory</summary><div className="org-excel-tools"><div><strong>Organisation directory maintained in Excel</strong><small>{source}</small></div><a href="data/org-directory.xlsx" download>Open editable Excel</a><label>Preview updated Excel<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => { onImport(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label></div></details>;
}

function OrgDirectorySection({ directory, source, onImport, view = "team" }: { directory: OrgDirectory; source: string; onImport?: (file?: File) => void; view?: "team" | "dsta" }) {
  const [clusterCode, setClusterCode] = useState(directory.clusters[0]?.code ?? "AI");
  const [subclusterName, setSubclusterName] = useState("");
  const effectiveClusterCode = directory.clusters.some((cluster) => cluster.code === clusterCode) ? clusterCode : directory.clusters[0]?.code ?? "AI";
  const cluster = directory.clusters.find((item) => item.code === effectiveClusterCode) ?? directory.clusters[0];
  const subclusters = directory.subclusters.filter((item) => item.clusterCode === cluster?.code);
  const selectedSubcluster = subclusters.find((item) => item.name === subclusterName) ?? subclusters[0];
  const dhPeople = directory.people.filter((person) => person.scopeType === "DH");
  const dhDirector = dhPeople.find((person) => person.role.toLowerCase().includes("director, digital hub")) ?? dhPeople[0];
  const dhSupportPeople = dhPeople.filter((person) => person !== dhDirector);
  const dstaPeople = directory.people.filter((person) => person.scopeType === "DSTA" && person.scopeName === "CE Office");
  const chiefExecutive = dstaPeople.find((person) => person.role.trim().toLowerCase() === "chief executive") ?? dstaPeople[0];
  const ceOfficeLeaders = dstaPeople.filter((person) => person !== chiefExecutive);
  const dstaGroups = Array.from(new Map(directory.dstaEntities.map((entity) => [entity.groupCode, { code: entity.groupCode, name: entity.groupName, purpose: entity.purpose }])).values());
  const subclusterPeople = directory.people.filter((person) => person.scopeType === "Sub-cluster" && (person.scopeName === selectedSubcluster?.name || person.scopeName === selectedSubcluster?.code));
  const dstaView = <><article className="dsta-introduction"><div><p className="eyebrow">About DSTA</p><h3>Turning technology into defence capability.</h3><p>DSTA is Singapore&apos;s defence technology agency. Its multidisciplinary teams develop and deliver technological and engineering solutions that strengthen Singapore&apos;s defence and security.</p></div><aside><strong>Digital Hub sits under</strong><span>Digital</span><small>Alongside other digital and cyber entities</small></aside></article><article className="dsta-org-chart"><header><p className="eyebrow">DSTA organisation at a glance</p><h3>The wider organisation</h3></header>{dstaPeople.length > 0 && <section className="ce-office"><div className="ce-office-heading"><p className="eyebrow">Chief Executive&apos;s Office</p><h4>DSTA leadership</h4></div>{chiefExecutive && <div className="ce-office-chief"><PersonCard person={chiefExecutive} /></div>}{ceOfficeLeaders.length > 0 && <><div className="ce-office-connector" aria-hidden="true"></div><div className="ce-office-people">{ceOfficeLeaders.map((person) => <PersonCard key={`${person.scopeName}-${person.name}`} person={person} />)}</div></>}</section>}<div className="dsta-group-grid">{dstaGroups.map((group) => { const entities = directory.dstaEntities.filter((entity) => entity.groupCode === group.code); const groupLead = directory.people.find((person) => person.scopeType === "DSTA Group" && person.scopeName === group.name); return <section className={group.code === "DIG" ? "digital-group" : ""} key={group.code}><div className="dsta-group-head"><span>{group.code}</span><div><h4>{group.name}</h4><p>{group.purpose}</p>{groupLead && <small>{groupLead.name}</small>}</div></div><div className="dsta-list-label"><span>{entities.length} entries</span><small>Scroll to view all</small></div><div className="dsta-entities" tabIndex={0} aria-label={`${group.name} programme centres and entities`}>{entities.map((entity) => <div className={entity.code === "DH" ? "current" : ""} key={`${entity.groupCode}-${entity.name}`}><strong>{entity.name}</strong>{entity.code && <small>{entity.code}</small>}</div>)}</div></section>; })}</div></article></>;

  if (view === "dsta") return <section className="cluster-onboarding reference-org" aria-labelledby="dsta-reference-title"><div className="section-heading"><div><p className="eyebrow">Where Digital Hub fits</p><h2 id="dsta-reference-title">Understand the wider organisation when you need it.</h2><p>Digital Hub is highlighted in the Digital group. The full structure is reference material, not a required onboarding task.</p></div></div>{dstaView}</section>;

  return <section className="cluster-onboarding team-finder" aria-labelledby="cluster-onboarding-title"><div className="section-heading"><div><p className="eyebrow">Find your team</p><h2 id="cluster-onboarding-title">Understand where your work sits.</h2><p>Choose your cluster and sub-cluster to see its purpose and the key leads you can approach.</p></div></div><OrganisationMaintenance source={source} onImport={onImport} /><article className="dh-org-chart"><header><p className="eyebrow">Digital Hub organisation chart</p><h3>Inside Digital Hub</h3><p>The clusters and business-support roles are shown as parallel direct-report groups under the Director.</p></header>{dhPeople.length > 0 && <div className="dh-leadership-chart">{dhDirector && <div className="dh-director"><PersonCard person={dhDirector} /></div>}<div className="dh-direct-report-label"><span>Direct reports to Director, Digital Hub</span></div><div className="dh-direct-report-groups"><section className="dh-report-group dh-cluster-group" aria-label="Digital Hub clusters"><div className="org-group-label"><span>Clusters</span><small>Choose a cluster to see its sub-clusters and key leads</small></div><div className="dh-cluster-row">{directory.clusters.map((item) => { const lead = directory.people.find((person) => person.scopeType === "Cluster" && (person.scopeName === item.name || person.scopeName === item.code)); return <ClusterLeadCard key={item.code} cluster={item} lead={lead} active={cluster?.code === item.code} onSelect={() => setClusterCode(item.code)} />; })}</div></section>{dhSupportPeople.length > 0 && <section className="dh-report-group dh-support-group" aria-label="Digital Hub business support"><div className="org-group-label"><span>Business support</span><small>P&amp;C, secretariat and HR support</small></div><div className="dh-support-row">{dhSupportPeople.map((person) => <PersonCard key={`${person.scopeName}-${person.name}`} person={person} />)}</div></section>}</div></div>}</article>{cluster && <article className="cluster-detail"><div className="cluster-detail-head"><div><p className="eyebrow">Your selected cluster</p><h3>{cluster.name}</h3><p>{cluster.description}</p></div><div className="cluster-first-step"><small>Getting oriented</small><strong>{cluster.onboardingFocus}</strong></div></div><div className="subcluster-tabs" role="tablist" aria-label={`${cluster.name} sub-clusters`}>{subclusters.map((item) => <button key={item.code} type="button" role="tab" aria-selected={selectedSubcluster?.name === item.name} className={selectedSubcluster?.name === item.name ? "active" : ""} onClick={() => setSubclusterName(item.name)}>{item.name}</button>)}</div>{selectedSubcluster && <div className="subcluster-panel"><div><p className="eyebrow">Selected sub-cluster</p><h4>{selectedSubcluster.name}</h4><p>{selectedSubcluster.description}</p></div><div className="subcluster-org"><small>Who to approach</small><p className="subcluster-contact-note">Key leads only — this is not a full staff directory.</p>{subclusterPeople.length ? <div>{subclusterPeople.map((person) => <PersonCard key={`${person.scopeName}-${person.name}`} person={person} />)}</div> : <p>Ask your supervisor or project manager for the current lead.</p>}</div></div>}</article>}</section>;
}

const rolePathways = {
  engineer: { label: "Engineer", title: "Build your technical foundation", intro: "Focus on the access, practices and development milestones that support your engineering role.", items: ["Confirm your engineering environment, repositories and project access with your supervisor.", "Check whether your appointment follows an SEM track and review the SEM-T requirements.", "Identify the technical courses and on-the-job experience that support your current work."] },
  senior: { label: "Senior Engineer / Project Manager", title: "Connect delivery, assurance and development", intro: "Your role may span technical leadership, project records, procurement and SEM-P progression.", items: ["Confirm the PMT, QMS and PQRL responsibilities that apply to your project.", "Use the procurement guidance when planning purchases or selecting approvers.", "Review your SEM-P position and the experience or courses still required."] },
  support: { label: "P&C / Shared Support", title: "Learn the processes you help others navigate", intro: "Focus on the directories, staff services and administration tools relevant to your responsibilities.", items: ["Confirm which staff processes and shared folders you maintain or support.", "Know where official source-owner guidance sits before directing colleagues.", "Use administrator tools only when they are part of your assigned responsibilities."] },
};

function RoleGuidanceSection({ setActive }: { setActive: (area: Area) => void }) {
  const [role, setRole] = useState<keyof typeof rolePathways>("engineer");
  const selected = rolePathways[role];
  return <section className="role-pathways"><div className="section-heading"><div><p className="eyebrow">Develop in your role</p><h2>Choose the guidance closest to your work.</h2><p>This changes only the guidance shown here. Everyone still has access to the same Digital Hub site.</p></div></div><div className="role-selector" role="tablist" aria-label="Role guidance">{Object.entries(rolePathways).map(([key, item]) => <button key={key} type="button" role="tab" aria-selected={role === key} className={role === key ? "active" : ""} onClick={() => setRole(key as keyof typeof rolePathways)}>{item.label}</button>)}</div><article className="role-guidance-card"><div><p className="eyebrow">For {selected.label}</p><h3>{selected.title}</h3><p>{selected.intro}</p></div><ul>{selected.items.map((item) => <li key={item}>{item}</li>)}</ul><div className="role-actions"><button onClick={() => setActive("training")}>Open Training &amp; SEM</button>{role === "senior" && <button onClick={() => setActive("quality")}>Open PMT &amp; quality</button>}{role === "support" && <button onClick={() => setActive("folders")}>Browse team folders</button>}</div></article></section>;
}

function ReferenceSection({ directory, source, setActive }: { directory: OrgDirectory; source: string; setActive: (area: Area) => void }) {
  return <section className="onboarding-reference"><div className="section-heading"><div><p className="eyebrow">Reference information</p><h2>Open these only when you need them.</h2><p>Benefits, office navigation and the wider organisation remain available without crowding your essential onboarding actions.</p></div></div><div className="reference-accordion"><details open><summary><span>Office and building guide</span><small>Lift connections, workplace basics and facilities</small></summary><div className="reference-content"><figure className="building-guide"><a href="assets/onboarding/dsta-building-guide.png" target="_blank" rel="noreferrer"><img src="assets/onboarding/dsta-building-guide.png" alt="DSTA building and lift access guide showing DTTA front wing, back wing and Annex connections" /></a><figcaption><div><strong>Getting around DSTA</strong><span>DTTA and Annex connect only at Levels 1, 2, 3 and 12.</span></div><a href="assets/onboarding/dsta-building-guide.png" target="_blank" rel="noreferrer">Open larger view <span className="arrow-icon" aria-hidden="true"></span></a></figcaption></figure></div></details><details><summary><span>Benefits and staff services</span><small>Leave, claims, wellbeing and employee services</small></summary><div className="reference-content reference-link-grid">{onboardingOfficialLinks.benefits.map((link) => <a key={link.title} href={link.url} target="_blank" rel="noreferrer"><strong>{link.title}</strong><small>{link.description}</small></a>)}</div></details><details><summary><span>Contacts and help</span><small>IT, Security, facilities, supervisor, buddy and P&amp;C</small></summary><div className="reference-content reference-help-grid"><article><strong>IT</strong><p>Use itSMC or call 6819 3388.</p></article><article><strong>Security</strong><p>Call 6819 3366. Confirm project clearance with your supervisor or project manager.</p></article><article><strong>Facilities</strong><p>Call 6819 5777 for maintenance and fault reporting.</p></article><article><strong>Local guidance</strong><p>Ask your supervisor, buddy or the P&amp;C team.</p></article></div></details><details><summary><span>How Digital Hub fits within DSTA</span><small>DSTA leadership, groups and programme centres</small></summary><div className="reference-content"><OrgDirectorySection directory={directory} source={source} view="dsta" /></div></details></div><div className="reference-shortcuts"><button onClick={() => setActive("security")}>Security clearance guidance</button><button onClick={() => setActive("training")}>Training &amp; SEM</button></div></section>;
}

function Onboarding({ setActive }: { setActive: (area: Area) => void }) {
  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [guideStep, setGuideStep] = useState(0);
  const [essentialStep, setEssentialStep] = useState(0);
  const [orgDirectory, setOrgDirectory] = useState<OrgDirectory>(fallbackOrgDirectory);
  const [orgSource, setOrgSource] = useState(typeof window !== "undefined" && window.location.protocol === "file:" ? "For local testing, choose the Excel file" : "Using the built-in directory");
  useEffect(() => {
    try {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setCompleted(JSON.parse(localStorage.getItem("digital-hub-onboarding-progress") || "{}"));
    } catch { /* Progress remains available for this visit. */ }
  }, []);
  useEffect(() => {
    if (window.location.protocol === "file:") return;
    fetch("data/org-directory.xlsx", { cache: "no-store" }).then((response) => response.ok ? response.arrayBuffer() : Promise.reject()).then((buffer) => { setOrgDirectory(parseOrgDirectoryWorkbook(buffer)); setOrgSource("Loaded from org-directory.xlsx"); }).catch(() => setOrgSource("Excel could not be loaded; using the built-in directory"));
  }, []);
  const importOrgDirectory = async (file?: File) => { if (!file) return; try { setOrgDirectory(parseOrgDirectoryWorkbook(await file.arrayBuffer())); setOrgSource(`Loaded ${file.name}`); } catch (_) { setOrgSource("That Excel file could not be read. Keep the sheet names and column headings unchanged."); } };
  const toggle = (key: string) => setCompleted((current) => {
    const next = { ...current, [key]: !current[key] };
    try { localStorage.setItem("digital-hub-onboarding-progress", JSON.stringify(next)); } catch (_) { /* The checklist still works without storage. */ }
    return next;
  });
  const essentialStageIndexes = [0, 1, 2, 4];
  const activeStageIndex = essentialStageIndexes[essentialStep];
  const activeStage = onboardingStages[activeStageIndex];
  const activeSection = onboardingSections[activeStageIndex];
  const officialLinks = onboardingOfficialLinks[activeSection.id] ?? [];
  const contextLinkGroups = onboardingContextLinkGroups[activeSection.id] ?? {};
  const contextualLinkTitles = new Set(Object.values(contextLinkGroups).flat());
  const additionalOfficialLinks = officialLinks.filter((link) => !contextualLinkTitles.has(link.title));
  const guideSteps = [
    { label: "Essentials for everyone", hint: "Your first week and common setup" },
    { label: "Find your team", hint: "Cluster, sub-cluster and people" },
    { label: "Develop in your role", hint: "Guidance relevant to your work" },
    { label: "Reference information", hint: "Benefits, building and DSTA" },
  ];

  return <main className="onboarding-page">
    <section className="page-hero onboarding-hero"><div className="content-shell"><p className="breadcrumb">Digital Hub <span>/</span> Getting Started</p><p className="eyebrow light">A shared guide for every new hire</p><h1>Welcome. Let&apos;s get you settled.</h1><p>Start with the common essentials, then open only the team and role guidance that applies to you.</p><div className="onboarding-hero-mascot" aria-hidden="true"><img src="assets/mascots/monkey-onboarding-v1.jpg" alt="" /></div></div></section>

    <div className="content-shell onboarding-workspace guided-onboarding">
      <section className="guide-intro"><div><p className="eyebrow">A simpler starting point</p><h2>Everyone sees the same site. You choose how deep to go.</h2><p>Complete the universal essentials first. Team, role and reference information stay available when they become relevant.</p></div><div className="contact-prompts"><span><strong>Supervisor</strong><p>Role and priorities</p></span><span><strong>Buddy</strong><p>Everyday questions</p></span><span><strong>P&amp;C team</strong><p>Processes and support</p></span></div></section>

      <nav className="guide-stepper" aria-label="Getting started sections">{guideSteps.map((step, index) => <button key={step.label} type="button" className={guideStep === index ? "active" : ""} aria-pressed={guideStep === index} onClick={() => setGuideStep(index)}><div><strong>{step.label}</strong><small>{step.hint}</small></div></button>)}</nav>

      {guideStep === 0 && <><nav className="essentials-subnav" aria-label="Universal essentials">{essentialStageIndexes.map((stageIndex, index) => <button key={stageIndex} className={essentialStep === index ? "active" : ""} onClick={() => setEssentialStep(index)}>{onboardingStages[stageIndex].label}</button>)}</nav><section className="guide-content" aria-live="polite"><aside className="guide-now"><p className="eyebrow">Personal checklist</p><h3>{activeStage.title}</h3><p>{activeStage.description}</p><div className="onboarding-checklist">{activeStage.items.map((item, itemIndex) => { const key = `${activeStageIndex}-${itemIndex}`; return <label key={key} className={completed[key] ? "is-complete" : ""}><input type="checkbox" checked={Boolean(completed[key])} onChange={() => toggle(key)} /><span>{item}</span></label>; })}</div></aside><article className={`onboarding-detail-panel topic-card-detail ${activeSection.id === "security" ? "security-detail" : ""}`} role="tabpanel"><header><p className="eyebrow">{activeSection.eyebrow}</p><h3>{activeSection.title}</h3><p>{activeSection.intro}</p></header><div className="onboarding-detail-grid">{activeSection.groups.map((group) => {
        const groupLinks = officialLinks.filter((link) => (contextLinkGroups[group.title] ?? []).includes(link.title));
        return <section key={group.title} className={`${activeSection.id === "security" && ["Before leaving your desk", "Classified documents", "USB and USB-C devices"].includes(group.title) ? "security-priority-card" : ""} ${group.title === "What to wear" ? "attire-guide-card" : ""} ${group.title === "Office basics" ? "office-basics-card" : ""} ${group.title === "Understand your first salary" ? "salary-guide-card" : ""} ${group.title === "Join team communications" ? "telegram-join-card" : ""}`}><OnboardingTopicIcon section={activeSection.id} title={group.title} /><h4>{group.title}</h4>{group.title === "What to wear" ? <AttireGuide /> : group.title === "Office basics" ? <OfficeBasicsGuide /> : group.title === "Understand your first salary" ? <FirstSalaryGuide /> : group.title === "Join team communications" ? <TelegramJoinGuide /> : <ul>{group.items.map((item) => <li key={item}>{item}</li>)}</ul>}{group.title === "Know your team and support" && <button className="onboarding-card-link" type="button" onClick={() => { setGuideStep(1); window.requestAnimationFrame(() => document.querySelector(".guide-stepper")?.scrollIntoView({ behavior: "smooth", block: "start" })); }}>Find your team <span className="arrow-icon" aria-hidden="true"></span></button>}{groupLinks.length > 0 && <div className="onboarding-context-links" aria-label={`${group.title} links`}>{groupLinks.map((link) => <a key={link.title} href={link.url} target="_blank" rel="noreferrer"><span><strong>{link.title}</strong><small>{link.description}</small></span><i className="arrow-icon" aria-hidden="true"></i></a>)}</div>}</section>;
      })}</div>{additionalOfficialLinks.length > 0 && <section className="onboarding-official-links"><div><p className="eyebrow">More useful links</p><h4>Other official resources</h4></div><div>{additionalOfficialLinks.map((link) => <a key={link.title} href={link.url} target="_blank" rel="noreferrer"><span><strong>{link.title}</strong><small>{link.description}</small></span><i className="arrow-icon" aria-hidden="true"></i></a>)}</div></section>}{activeSection.id === "security" && <button className="onboarding-security-link" type="button" onClick={() => setActive("security")}>Open Security clearance guidance <span className="arrow-icon" aria-hidden="true"></span></button>}</article></section></>}
      {guideStep === 1 && <OrgDirectorySection directory={orgDirectory} source={orgSource} onImport={importOrgDirectory} view="team" />}
      {guideStep === 2 && <RoleGuidanceSection setActive={setActive} />}
      {guideStep === 3 && <ReferenceSection directory={orgDirectory} source={orgSource} setActive={setActive} />}

      <div className="curator-notice onboarding-note"><strong>Use this as your guide.</strong><span>For role- or project-specific requirements, confirm with your supervisor or the official process owner.</span></div>
    </div>
  </main>;
}

function StaffMovementPage({ records, importedAt, source, publishState, onImport, onClear }: { records: StaffMovement[]; importedAt: string; source: MovementSource; publishState: MovementPublishState; onImport: (file?: File) => void; onClear: () => void }) {
  const [query, setQuery] = useState("");
  const days = useMemo(() => Array.from({ length: 14 }, (_, index) => { const date = new Date(); date.setHours(0, 0, 0, 0); date.setDate(date.getDate() + index); return date; }), []);
  const start = dateKey(days[0]), end = dateKey(days[13]);
  const visible = records.filter((record) => record.endDate >= start && record.startDate <= end && record.name.toLowerCase().includes(query.toLowerCase()));
  const names = Array.from(new Set(visible.map((record) => record.name))).sort((a, b) => a.localeCompare(b));
  const dayPosition = (value: string) => Math.round((new Date(`${value}T00:00:00`).getTime() - days[0].getTime()) / 86400000);
  const sourceLabel = source === "local" ? "Local preview" : source === "shared" ? "Shared Excel list" : "No list loaded";
  return <main className="movement-page"><section className="page-hero movement-hero"><div className="content-shell"><p className="breadcrumb">Digital Hub <span>/</span> Staff Movement</p><p className="eyebrow light">Next 14 days</p><h1>Who is around?</h1><p>See upcoming staff movement and check whether a PAA is expected to be around.</p></div></section><div className="content-shell movement-workspace"><section className="movement-import"><div><p className="eyebrow">Shared Excel list</p><h2>Import once, update it for everyone</h2><p>Choose the latest Staff Movement Excel file. The Gantt chart uses only the <b>Name</b> and <b>Period</b> columns, then SharePoint overwrites <b>data/staff-movement.xlsx</b>. Covering Officer, Type and Location are ignored for PAA availability.</p><div className={`movement-source ${source}`}><strong>{sourceLabel}</strong><span>{source === "local" ? "The chart is updated here, but the shared file was not changed." : source === "shared" ? "Everyone using the site sees this version after refreshing." : "Import the latest Excel list from the SharePoint page."}</span></div>{publishState.message && <div className={`movement-publish-status ${publishState.status}`} role="status">{publishState.message}</div>}</div><div className="movement-import-actions"><label className={publishState.status === "publishing" ? "is-busy" : ""}>{publishState.status === "publishing" ? "Publishing..." : "Import and share Excel"}<input type="file" disabled={publishState.status === "publishing"} accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => { onImport(event.target.files?.[0]); event.currentTarget.value = ""; }} /></label>{source === "local" && <button type="button" onClick={onClear}>Return to shared Excel</button>}</div></section><div className="movement-summary"><span><small>{source === "local" ? "Imported on this device" : "Shared file updated"}</small><strong>{importedAt ? new Date(importedAt).toLocaleString("en-SG") : "Date unavailable"}</strong></span><span><small>Movement entries</small><strong>{records.length}</strong></span><span><small>People away in next 14 days</small><strong>{names.length}</strong></span></div><section className="movement-chart-card"><div className="movement-toolbar"><div><p className="eyebrow">Planning view</p><h2>Staff movement Gantt chart</h2></div><label><span className="search-icon" aria-hidden="true"></span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a staff member" aria-label="Find a staff member" /></label></div>{records.length ? <div className="movement-gantt-wrap"><div className="movement-gantt"><div className="movement-row movement-head"><div className="movement-name">Staff member</div>{days.map((day) => <div key={dateKey(day)} className={`movement-day ${[0, 6].includes(day.getDay()) ? "weekend" : ""}`}><span>{day.toLocaleDateString("en-SG", { weekday: "short" })}</span><b>{day.getDate()}</b></div>)}</div>{names.map((name) => { const movements = visible.filter((record) => record.name === name); return <div className="movement-row" key={name}><div className="movement-name"><strong>{name}</strong><small>{movements.length} period{movements.length === 1 ? "" : "s"}</small></div>{days.map((day) => <div key={dateKey(day)} className={`movement-day ${[0, 6].includes(day.getDay()) ? "weekend" : ""}`} />)}{movements.map((movement, index) => { const first = Math.max(0, dayPosition(movement.startDate)), last = Math.min(13, dayPosition(movement.endDate)); return <div key={`${movement.startDate}-${movement.endDate}-${index}`} className="movement-bar" style={{ left: `calc(220px + (100% - 220px) * ${first} / 14 + 4px)`, width: `calc((100% - 220px) * ${last - first + 1} / 14 - 8px)` }} title={`${movement.startDate} to ${movement.endDate}`}>Away</div>; })}</div>; })}{!names.length && <div className="movement-empty">No staff movement falls within the next 14 days.</div>}</div></div> : <div className="movement-empty"><strong>No movement entries found.</strong><p>Import the latest Staff Movement Excel file above.</p></div>}</section><p className="movement-caveat">PAA availability matches the Name and Period columns only. Covering Officer is intentionally ignored because a covering officer is not automatically authorised to act as a PAA; routing continues to check the listed PAA 1 and PAA 2.</p></div></main>;
}

function ProcessLayout({ area, title, intro, authority, children }: { area: string; title: string; intro: string; authority: string; children: React.ReactNode }) {
  return (
    <main>
      <section className="page-hero"><div className="content-shell"><p className="breadcrumb">Digital Hub <span>/</span> Curated guidance <span>/</span> {area}</p><p className="eyebrow light">Curated guidance & official directions</p><h1>{title}</h1><p>{intro}</p><div className="page-meta"><span><small>Official source</small><strong>{authority}</strong></span><span><small>Hub role</small><strong className="approved"><i className="status-indicator" aria-hidden="true"></i>Curate & direct</strong></span></div></div></section>
      <div className="content-shell process-shell">{children}</div>
    </main>
  );
}

function PageGovernance({ entry }: { entry: SiteRegisterEntry }) {
  const reviewed = parseMovementDate(entry.lastReviewed);
  const reviewedLabel = reviewed ? reviewed.toLocaleDateString("en-SG", { day: "numeric", month: "short", year: "numeric" }) : entry.lastReviewed;
  return <aside className="content-governance" aria-label="Page maintenance information"><div className="content-shell content-governance-inner"><div><small>Kept current by</small><strong>{entry.contentOwner}</strong></div><div><small>Last reviewed</small><strong>{reviewedLabel}</strong></div><p><strong>Spotted something outdated?</strong> Tell the P&amp;C team. They will coordinate the update with the relevant process owner.</p></div></aside>;
}

function Procurement({ siteLinks, staffMovements, movementImportedAt }: { siteLinks: SiteLinks; staffMovements: StaffMovement[]; movementImportedAt: string }) {
  const localFileMode = typeof window !== "undefined" && window.location.protocol === "file:";
  const [hasPcfa, setHasPcfa] = useState<"yes" | "no">("yes");
  const [purchaseValue, setPurchaseValue] = useState<"belowLimit" | "atOrAboveLimit">("belowLimit");
  const [activeProcurementStep, setActiveProcurementStep] = useState(0);
  const [paaMappings, setPaaMappings] = useState<PaaMapping[]>(() => {
    if (typeof window !== "undefined" && Array.isArray(window.DIGITAL_HUB_PAA_DIRECTORY) && window.DIGITAL_HUB_PAA_DIRECTORY.length) {
      return window.DIGITAL_HUB_PAA_DIRECTORY.map((item) => ({ ...item, group: normalisePaaGroup(item.group, item.cluster) }));
    }
    return fallbackPaaMappings;
  });
  const [paaSource, setPaaSource] = useState(localFileMode ? "For local testing, choose the Excel file below" : "Using the built-in list");
  const [acceptanceOfficers, setAcceptanceOfficers] = useState<AcceptanceOfficer[]>(fallbackAcceptanceOfficers);
  const [acoSource, setAcoSource] = useState(localFileMode ? "For local testing, choose the Excel file below" : "Using the built-in list");
  const pcfaListUrl = siteLinks.pcfaList?.trim() ?? "";
  const hasPcfaListUrl = Boolean(pcfaListUrl && !pcfaListUrl.includes("PASTE_") && pcfaListUrl !== "#");
  const [paaCluster, setPaaCluster] = useState(paaMappings[0]?.cluster ?? "not-listed");
  const [paaBand, setPaaBand] = useState<PaaBand>("upTo600");
  useEffect(() => {
    if (window.location.protocol === "file:") {
      return;
    }
    fetch("data/paa-directory.xlsx", { cache: "no-store" })
      .then((response) => response.ok ? response.arrayBuffer() : Promise.reject())
      .then((buffer) => {
        const mappings = parsePaaWorkbook(buffer);
        setPaaMappings(mappings);
        setPaaCluster(mappings[0].cluster);
        setPaaSource("Loaded from paa-directory.xlsx");
      })
      .catch(() => setPaaSource("Excel could not be loaded; using the built-in list"));
  }, []);
  useEffect(() => {
    if (window.location.protocol === "file:") {
      return;
    }
    fetch("data/acceptance-officers.xlsx", { cache: "no-store" })
      .then((response) => response.ok ? response.arrayBuffer() : Promise.reject())
      .then((buffer) => {
        setAcceptanceOfficers(parseAcceptanceOfficersWorkbook(buffer));
        setAcoSource("Loaded from acceptance-officers.xlsx");
      })
      .catch(() => setAcoSource("Excel could not be loaded; using the built-in list"));
  }, []);
  const importPaaWorkbook = async (file?: File) => {
    if (!file) return;
    try {
      const mappings = parsePaaWorkbook(await file.arrayBuffer());
      setPaaMappings(mappings);
      setPaaCluster(mappings[0].cluster);
      setPaaSource(`Loaded ${file.name}`);
    } catch {
      setPaaSource("That Excel file could not be read. Keep the six column headings unchanged.");
    }
  };
  const importAcceptanceOfficersWorkbook = async (file?: File) => {
    if (!file) return;
    try {
      setAcceptanceOfficers(parseAcceptanceOfficersWorkbook(await file.arrayBuffer()));
      setAcoSource(`Loaded ${file.name}`);
    } catch {
      setAcoSource("That Excel file could not be read. Keep the Name, Role, Status and Notes headings unchanged.");
    }
  };
  const selectedPaa = paaMappings.find((item) => item.cluster === paaCluster);
  const normalisePersonName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");
  const availabilityForPaa = (name: string) => {
    if (!staffMovements.length) return { tone: "unknown", label: "No movement list imported", detail: "Import the Staff Movement Excel file" };
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const fortnight = new Date(today); fortnight.setDate(fortnight.getDate() + 13);
    const matching = staffMovements.filter((movement) => normalisePersonName(movement.name) === normalisePersonName(name));
    const active = matching.find((movement) => new Date(`${movement.startDate}T00:00:00`) <= today && new Date(`${movement.endDate}T23:59:59`) >= today);
    const upcoming = matching.filter((movement) => new Date(`${movement.endDate}T23:59:59`) >= today && new Date(`${movement.startDate}T00:00:00`) <= fortnight).sort((a, b) => a.startDate.localeCompare(b.startDate))[0];
    return active ? { tone: "away", label: "Away today", detail: `${active.startDate} to ${active.endDate}` } : upcoming ? { tone: "upcoming", label: "Away within 14 days", detail: `${upcoming.startDate} to ${upcoming.endDate}` } : { tone: "available", label: "No absence shown", detail: movementImportedAt ? `Calendar imported ${new Date(movementImportedAt).toLocaleDateString("en-SG")}` : "Based on the imported calendar" };
  };
  const activePaaBand: PaaBand = hasPcfa === "no" ? "upTo600" : paaBand;
  const routeThreshold = hasPcfa === "yes" ? "$1M" : "$70k";
  const route: "decentralised" | "centralised" = purchaseValue === "belowLimit" ? "decentralised" : "centralised";
  const pcfaRouteSteps = [
    ["01", "Raise the PR", "Create the Purchase Requisition first with the requirement, estimated value, cost centre, required date and available supporting documents."],
    ["02", "Raise the PO and select the PAA", "Create the Purchase Order from the approved PR, then select the applicable Purchase Approving Authority within the PO."],
    ["03", "Submit the PO for PAA approval", "Route the PO to the selected PAA and address any clarification or supporting-document requests."],
    ["04", "Release the approved PO", "Issue the approved Purchase Order to the supplier before work begins or goods are delivered."],
    ["05", "Complete goods/service receipt", "Only an authorised Acceptance Officer (AcO) may perform the goods/service receipt in the system, within 14 calendar days of receiving the goods or services."],
    ["06", "Keep the record", "Retain the PR, PO, approvals, receipt and invoice evidence in the official location."],
  ];
  const nonPcfaRouteSteps = [
    ["01", "Raise the PR", "Create the Purchase Requisition first with the requirement, estimated value, cost centre, required date and available supporting documents."],
    ["02", "Obtain the required quotations", "Complete the required sourcing and gather quotation evidence based on the applicable procurement rules."],
    ["03", "Evaluate and select", "Document the evaluation, supplier selection and any required recommendation approvals."],
    ["04", "Raise the PO and select the PAA", "Create the Purchase Order from the approved PR, then select the applicable Purchase Approving Authority within the PO."],
    ["05", "Submit the PO for PAA approval", "Route the PO to the selected PAA and address any clarification or supporting-document requests."],
    ["06", "Release the approved PO", "Issue the approved Purchase Order to the supplier before work begins or goods are delivered."],
    ["07", "Complete goods/service receipt", "Only an authorised Acceptance Officer (AcO) may perform the goods/service receipt in the system, within 14 calendar days of receiving the goods or services."],
    ["08", "Keep the record", "Retain the PR, PO, approvals, quotations, evaluation, receipt and invoice evidence in the official location."],
  ];
  const centralisedRouteSteps = [
    ["01", "Define the requirement", "Confirm scope, estimated value, delivery date, funding and business justification."],
    ["02", "Check the centralised category", "Confirm the requirement must be managed or sourced by Central Procurement."],
    ["03", "Submit the request", "Raise the required intake or PR with complete specifications and supporting documents."],
    ["04", "Work with the assigned buyer", "Respond to clarification, support the sourcing strategy and agree evaluation criteria."],
    ["05", "Evaluate and approve", "Participate in evaluation and obtain the required recommendation and award approvals."],
    ["06", "PO or contract creation", "Ensure the authorised PO or contract is in place before supplier performance begins."],
    ["07", "Manage delivery", "Monitor performance, variations, acceptance, receipt and invoice processing."],
    ["08", "Close and retain", "Complete closeout and retain the official procurement and contract record."],
  ];
  const routeSteps = route === "centralised" ? centralisedRouteSteps : hasPcfa === "yes" ? pcfaRouteSteps : nonPcfaRouteSteps;
  const timelineLabels = route === "centralised"
    ? ["Define", "Check route", "Submit", "Buyer", "Approve", "PO / contract", "Manage", "Close"]
    : hasPcfa === "yes"
      ? ["Raise PR", "Raise PO", "Submit PO", "Release PO", "Receive", "Record"]
      : ["Raise PR", "Quotes", "Select", "Raise PO", "Submit PO", "Release PO", "Receive", "Record"];
  const paaStepIndex = hasPcfa === "yes" ? 1 : 3;
  const receiptStepIndex = hasPcfa === "yes" ? 4 : 6;
  const activeAcceptanceOfficers = acceptanceOfficers.filter((officer) => officer.status.trim().toLowerCase() === "active");
  return <ProcessLayout area="Procurement" title="Procurement guidance" intro="Understand which purchasing route applies, what you need to prepare, and where to go for official action and support." authority="Official Procurement policy & directories">
    <div className="curator-notice"><strong>This Hub does not own the procurement process.</strong><span>It summarises common actions and points you to the authoritative policy, system and support directory. Official instructions take precedence.</span></div>
    <section className="route-guide">
      <div className="section-heading"><div><p className="eyebrow">Find the right route</p><h2>Check the Period Contract and Framework Agreement (PCFA), then the purchase value</h2><p>First check whether the item is covered by a PCFA, then use the two switches to determine the route.</p></div></div>
      <div className="route-decision">
        <div className="decision-question toggle-question"><span>1</span><div><strong>Is the item covered by an existing PCFA?</strong><small>Check the official list before answering.</small>{hasPcfaListUrl ? <a className="pcfa-list-link" href={pcfaListUrl} target="_blank" rel="noreferrer">Open official PCFA list</a> : <span className="pcfa-list-unset">PCFA list URL to be added</span>}</div><button className={`decision-switch ${hasPcfa === "yes" ? "active" : ""}`} role="switch" aria-checked={hasPcfa === "yes"} onClick={() => { setHasPcfa(hasPcfa === "yes" ? "no" : "yes"); setActiveProcurementStep(0); }}><span className="switch-track"><i /></span><b>{hasPcfa === "yes" ? "Yes" : "No"}</b></button></div>
        <div className="decision-question toggle-question"><span>2</span><div><strong>Purchase below {routeThreshold}?</strong><small>{purchaseValue === "belowLimit" ? `Estimated value is below ${routeThreshold}.` : `Estimated value is ${routeThreshold} or more.`}</small></div><button className={`decision-switch ${purchaseValue === "belowLimit" ? "active" : ""}`} role="switch" aria-checked={purchaseValue === "belowLimit"} onClick={() => { setPurchaseValue(purchaseValue === "belowLimit" ? "atOrAboveLimit" : "belowLimit"); setActiveProcurementStep(0); }}><span className="switch-track"><i /></span><b>{purchaseValue === "belowLimit" ? "Yes" : "No"}</b></button></div>
        <div className={`route-result ${route}`} aria-live="polite"><small>Your route</small><strong>{route === "decentralised" ? "Decentralised purchase" : "Centralised purchase"}</strong><p>{route === "decentralised" ? hasPcfa === "yes" ? "The item is covered by a PCFA and the purchase is below $1M." : "The item is not covered by a PCFA, but the purchase is below $70k." : hasPcfa === "yes" ? "The purchase is $1M or more, so work with Central Procurement." : "The item is not covered by a PCFA and the purchase is $70k or more, so work with Central Procurement."}</p></div>
      </div>
    </section>
    <section className="process-section wide procurement-workflow">
      <div className="section-heading"><div><p className="eyebrow">{route} purchase</p><h2>{route === "decentralised" ? "From PR to PO and receipt" : "Work with Central Procurement"}</h2><p>Select a workflow step to see its instructions and anything you need to prepare.</p></div></div>
      <div className="compact-timeline">
        <div className="timeline-track-wrap"><div className="timeline-track" style={{ gridTemplateColumns: `repeat(${routeSteps.length}, 1fr)` }} role="tablist" aria-label={`${route} procurement stages`}>{routeSteps.map(([number, title], index) => <button key={number} role="tab" aria-selected={activeProcurementStep === index} className={activeProcurementStep === index ? "active" : activeProcurementStep > index ? "visited" : ""} onClick={() => setActiveProcurementStep(index)} title={title}><span>{number}</span><small>{timelineLabels[index]}</small></button>)}</div></div>
        <div className="timeline-detail" role="tabpanel"><div><small>Step {activeProcurementStep + 1} of {routeSteps.length}</small><strong>{routeSteps[activeProcurementStep][1]}</strong><p>{routeSteps[activeProcurementStep][2]}</p></div><nav aria-label="Timeline controls"><button className="previous-button" disabled={activeProcurementStep === 0} onClick={() => setActiveProcurementStep((step) => Math.max(0, step - 1))}>Previous</button><button className="next-button" disabled={activeProcurementStep === routeSteps.length - 1} onClick={() => setActiveProcurementStep((step) => Math.min(routeSteps.length - 1, step + 1))}>Next</button></nav></div>
      </div>
      {activeProcurementStep === 0 && <section className="step-support-panel pr-preparation"><div className="support-panel-heading"><div><p className="eyebrow">What you need for this step</p><h3>{route === "decentralised" ? "Prepare before raising the PR" : "Prepare your request for Central Procurement"}</h3><p>Tick these off as you gather the information. The checklist stays on this device only.</p></div><img src="assets/mascots/monkey-procurement.jpg" alt="Monkey preparing procurement documents" /></div><div className="pr-check-grid"><label><input type="checkbox" /> Clear requirement and scope</label><label><input type="checkbox" /> Estimated purchase value</label><label><input type="checkbox" /> Budget owner and cost centre</label><label><input type="checkbox" /> Required delivery date</label><label><input type="checkbox" /> Quotations, when required</label><label><input type="checkbox" /> Supporting documents ready</label></div></section>}
      {route === "decentralised" && activeProcurementStep === paaStepIndex && <section className="step-support-panel inline-paa" id="paa-lookup"><div className="section-heading"><div><p className="eyebrow">PAA selection within the PO</p><h2>Who should you select as PAA?</h2><p>Choose your cluster and purchase value. Clusters are separated under CAPE, AI and DE in the dropdown.</p></div><span className="directory-status">Quick lookup</span></div><div className="paa-excel-tools"><div><strong>PAA list maintained in Excel</strong><small>{paaSource}</small></div><a href="data/paa-directory.xlsx" download>Open PAA Excel</a><label>Test updated Excel<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => importPaaWorkbook(event.target.files?.[0])} /></label></div><div className="paa-controls"><label><span>Your cluster</span><select value={paaCluster} onChange={(event) => setPaaCluster(event.target.value)}>{paaGroups.map((group) => { const clusters = paaMappings.filter((item) => item.group === group); return <optgroup key={group} label={group}>{clusters.length ? clusters.map((item) => <option key={item.cluster} value={item.cluster}>{item.cluster}</option>) : <option value={`empty-${group}`} disabled>No clusters added yet</option>}</optgroup>; })}<option value="not-listed">My cluster is not listed</option></select></label><fieldset><legend>Purchase value</legend>{hasPcfa === "no" ? <div className="paa-fixed-value"><strong>Below $70k</strong><small>No applicable PCFA</small></div> : <div className="paa-band-toggle"><button type="button" className={paaBand === "upTo600" ? "active" : ""} onClick={() => setPaaBand("upTo600")}><strong>Up to $600k</strong></button><button type="button" className={paaBand === "upTo1m" ? "active" : ""} onClick={() => setPaaBand("upTo1m")}><strong>Above $600k to $1m</strong></button></div>}</fieldset></div>{selectedPaa ? <div className="paa-result" aria-live="polite"><div className="paa-result-head"><div><small>Your selection</small><strong>{selectedPaa.group} / {selectedPaa.cluster} / {hasPcfa === "no" ? "Below $70k" : activePaaBand === "upTo600" ? "Up to $600k" : "Above $600k to $1m"}</strong></div><span>Select in this order</span></div><div className="paa-grid">{(["es", "gebiz"] as const).map((system) => { const contacts = selectedPaa.bands[activePaaBand][system]; return <article key={system}><span>{system === "es" ? "ES" : "GB"}</span><div><p className="paa-system">{system === "es" ? "ES approval" : "GeBIZ approval"}</p><ol>{([contacts.primary,contacts.backup] as const).map((name,index) => { const availability = availabilityForPaa(name); return <li key={name}><em>{index+1}</em><div><small>{index === 0 ? "Primary PAA to select" : "Backup PAA"}</small><strong>{name}</strong><span className={`paa-availability ${availability.tone}`}><i />{availability.label}</span><small>{availability.detail}</small></div></li>; })}</ol></div></article>; })}</div><p className="paa-note">Availability is checked against the Name and Period columns in the shared Staff Movement Excel file. Covering Officer is ignored. Select the Primary PAA first; use the Backup PAA when the Primary PAA is unavailable.</p></div> : <div className="paa-empty"><strong>This cluster has not been added yet.</strong><p>Add the cluster and PAA rows in the Excel directory, or check with Procurement Operations before submitting the PO.</p></div>}</section>}
      {route === "decentralised" && activeProcurementStep === receiptStepIndex && <section className="step-support-panel aco-receipt-panel" id="aco-receipt"><div className="aco-alert"><span aria-hidden="true">!</span><div><p className="eyebrow">Required control</p><h3>Only an authorised Acceptance Officer (AcO) can complete this step</h3><p>The AcO shall perform the goods/service receipt in the system <strong>within 14 calendar days</strong> of receiving the goods or services.</p></div><strong className="aco-deadline">14 days<small>calendar days</small></strong></div><div className="section-heading aco-heading"><div><p className="eyebrow">Who can perform the receipt?</p><h2>Current authorised Acceptance Officers</h2><p>Ask one of the active officers below to complete the system receipt.</p></div><span className="directory-status">Excel managed</span></div><div className="paa-excel-tools aco-excel-tools"><div><strong>AcO list maintained in Excel</strong><small>{acoSource}</small></div><a href="data/acceptance-officers.xlsx" download>Open AcO Excel</a><label>Test updated Excel<input type="file" accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" onChange={(event) => importAcceptanceOfficersWorkbook(event.target.files?.[0])} /></label></div>{activeAcceptanceOfficers.length ? <div className="aco-officer-grid" aria-live="polite">{activeAcceptanceOfficers.map((officer) => <article className="aco-officer-card" key={officer.name}><span>{officer.name.slice(0, 1).toUpperCase()}</span><div><small>Authorised AcO</small><strong>{officer.name}</strong><p>{officer.notes || officer.role}</p></div><b>Active</b></article>)}</div> : <div className="paa-empty"><strong>No active Acceptance Officer is listed.</strong><p>Contact Procurement Operations before attempting the goods/service receipt.</p></div>}</section>}
    </section>
  </ProcessLayout>;
}

function Security() {
  const steps = [["01", "Confirm clearance type", "Check the access, project and citizenship requirements for the role."], ["02", "Gather documents", "Prepare identity, employment and supporting declarations before submission."], ["03", "Obtain sponsorship", "The authorised sponsor confirms the business requirement and clearance level."], ["04", "Submit application", "Complete all declarations accurately and respond promptly to follow-up requests."], ["05", "Track & maintain", "Monitor status, report changes and begin renewal at least 90 days before expiry."]];
  return <ProcessLayout area="Security clearance" title="Security clearance guidance" intro="Understand the requirements, prepare a complete application and follow the official security direction for submission and maintenance." authority="Personnel Security official guidance">
    <div className="notice warning"><span>!</span><div><strong>Protect personal information</strong><p>This Hub contains guidance only. Do not upload personal clearance records or identity documents here.</p></div></div>
    <section className="process-section"><div className="section-heading"><div><p className="eyebrow">Application journey</p><h2>From requirement to active clearance</h2></div></div><div className="step-list">{steps.map(([number, title, copy]) => <button key={number}><span>{number}</span><div><strong>{title}</strong><p>{copy}</p></div><b className="arrow-icon" aria-hidden="true"></b></button>)}</div></section>
    <aside className="side-card"><img className="section-mascot" src="assets/mascots/monkey-security.jpg" alt="Monkey holding a security shield" /><p className="eyebrow">Prepare first</p><h3>Application checklist</h3><label><input type="checkbox" /> Clearance level confirmed</label><label><input type="checkbox" /> Sponsor identified</label><label><input type="checkbox" /> Identity documents ready</label><label><input type="checkbox" /> Employment history complete</label><label><input type="checkbox" /> Overseas details prepared</label><div className="support-box"><strong>Urgent operational need?</strong><p>Contact Personnel Security for advice on priority handling.</p><button>View contacts</button></div></aside>
  </ProcessLayout>;
}

function Quality() {
  return <ProcessLayout area="PMT & quality" title="PMT & quality guidance" intro="Find curated preparation guidance and navigate to the official PMT, QMS and PQRL sources, controlled templates and process-owner contacts." authority="Official PMT/QMS controlled document library">
    <div className="curator-notice"><strong>This Hub does not own the PMT or quality processes.</strong><span>It helps staff understand common preparation activities and find the authoritative process, controlled documents and responsible owner. Official instructions take precedence.</span></div>
    <div className="quality-intro-mascot"><img src="assets/mascots/monkey-quality.jpg" alt="Monkey beside organised quality folders" /><div><span>Quality made friendlier</span><strong>Find the right guidance and records.</strong><p>Start with the controlled QMS source, confirm project-specific requirements with the responsible owner, and maintain evidence in the official repository.</p></div></div><div className="quality-grid"><article><span>QMS</span><h3>Quality Management System</h3><p>Find the current policies, controlled procedures, templates and defined quality responsibilities.</p><button className="with-arrow">Open official QMS source</button></article><article className="featured"><span>PQRL</span><h3>Project Quality Record List</h3><p>Understand common record-list activities, then use the approved template and process-owner direction.</p><button className="with-arrow">View PQRL owner guidance</button></article><article><span>PMT</span><h3>Project reviews</h3><p>Find the applicable review framework, readiness expectations, evidence requirements and decision records.</p><button className="with-arrow">Open official review framework</button></article><article><span>ASSURE</span><h3>Assurance & improvement</h3><p>Navigate to the official guidance for audits, non-conformance, corrective action and lessons learned.</p><button className="with-arrow">Find assurance guidance</button></article></div>
    <section className="process-section wide"><div className="section-heading"><div><p className="eyebrow">PQRL readiness guide</p><h2>Common activities for keeping records complete</h2><p>This summary is for orientation. Follow the approved PQRL procedure, template and project-specific direction for the controlling requirements.</p></div></div><div className="lifecycle"><div><b>1</b><strong>Confirm</strong><p>Confirm with the responsible owner when a PQRL is required and which approved template applies.</p></div><div><b>2</b><strong>Establish</strong><p>Set up the PQRL in the official location and identify expected records, owners and acceptance needs.</p></div><div><b>3</b><strong>Maintain</strong><p>Keep statuses and links current as controlled evidence is produced and accepted.</p></div><div><b>4</b><strong>Review</strong><p>Use the official criteria to check completeness at the applicable reviews or assurance points.</p></div><div><b>5</b><strong>Close</strong><p>Resolve gaps and follow the authorised approval, closeout and records-retention instructions.</p></div></div></section>
  </ProcessLayout>;
}

function Training({ theme, siteLinks }: { theme: "light" | "dark"; siteLinks: SiteLinks }) {
  const [tab, setTab] = useState<"courses" | "development" | "sem">("courses");
  const semFrame = useRef<HTMLIFrameElement>(null);
  const semProgressAdvisorUrl = siteLinks.semProgressAdvisor;
  const syncSemTheme = () => semFrame.current?.contentWindow?.postMessage({ type: "digital-hub-theme", theme }, "*");
  useEffect(() => { if (tab === "sem") syncSemTheme(); }, [theme, tab]);
  return <main><section className="page-hero tools-hero training-hero"><div className="content-shell"><p className="breadcrumb">Digital Hub <span>/</span> Training</p><p className="eyebrow light">Learn and grow</p><h1>Training</h1><p>Plan your development, apply for courses through the right route and understand your SEM journey.</p><div className="training-hero-mascot" aria-hidden="true"><img src="assets/mascots/monkey-sem-v3.jpg" alt="" /></div></div></section><div className="content-shell training-workspace"><div className="training-tabs" role="tablist" aria-label="Training sections"><button role="tab" aria-selected={tab === "courses"} className={tab === "courses" ? "active" : ""} onClick={() => setTab("courses")}>Courses &amp; applications</button><button role="tab" aria-selected={tab === "development"} className={tab === "development" ? "active" : ""} onClick={() => setTab("development")}>Development plan</button><button role="tab" aria-selected={tab === "sem"} className={tab === "sem" ? "active" : ""} onClick={() => setTab("sem")}>SEM</button></div>{tab === "courses" ? <section className="training-panel"><div className="section-heading"><div><p className="eyebrow">Before you apply</p><h2>Find a course and send it to the right approvers.</h2><p>Browse Academy, SEM, domain, specialised, PC and online learning opportunities, then submit the application in SDP.</p></div></div><div className="training-guide-grid"><article className="sdp-card"><span className="training-card-label">Find and apply</span><h3>Staff Development Portal</h3><p>Browse the catalogue, check the course details and submit your application. If an approved course or date is unavailable, follow the Academy process for adding or updating it.</p>{siteLinks.staffDevelopmentPortal ? <a href={siteLinks.staffDevelopmentPortal} target="_blank" rel="noreferrer">Open SDP <i className="arrow-icon" aria-hidden="true"></i></a> : <span className="training-link-unset">SDP link to be added in site-links.xlsx</span>}</article><article className="training-approval-card"><span className="training-card-label">Using the DH training vote</span><h3>Select these approvers in SDP</h3><div className="approval-route"><div><b>1</b><span><small>Reporting Officer (RO)</small><strong>Your direct supervisor</strong></span></div><i aria-hidden="true"></i><div><b>2</b><span><small>Approving Officer (AO)</small><strong>AD (P&amp;C)</strong></span></div></div><p className="approval-note">Project-funded training uses the applicable Project Funded Training record route in SDP. Confirm the funding source before submission.</p></article></div><div className="curator-notice"><strong>Not sure which vote or approver applies?</strong><span>Check with your supervisor or the DH training coordinator before submitting. Official training instructions take precedence.</span></div></section> : tab === "development" ? <section className="training-panel development-panel"><div className="section-heading"><div><p className="eyebrow">Your growth</p><h2>Turn career conversations into a practical development plan.</h2><p>Use SDP to keep your goals, competencies, development plans and training records together.</p></div></div><div className="development-steps"><article><span>01</span><div><h3>Discuss your direction</h3><p>Talk to your supervisor about role expectations, career goals, target competencies and the experience you need next.</p></div></article><article><span>02</span><div><h3>Update your plans in SDP</h3><p>Keep your Personalised Career Development Plan and Annual Performance &amp; Development Plan current.</p></div></article><article><span>03</span><div><h3>Choose suitable learning</h3><p>Select courses that close competency gaps and support the work you are expected to take on.</p></div></article><article><span>04</span><div><h3>Review progress regularly</h3><p>Revisit your development and SEM progress during your first 30 to 90 days and at later career conversations.</p></div></article></div><div className="development-links"><a href="https://personalpage.dsta.gov.sg/Home/SDPLandingPage.aspx" target="_blank" rel="noreferrer"><strong>Open Staff Development Portal</strong><small>Development plans, competency updates and training applications</small><i className="arrow-icon" aria-hidden="true"></i></a><a href="https://eworkplace.dsta.gov.sg/Academy/Pages/DSTA-Academy-Courses.aspx" target="_blank" rel="noreferrer"><strong>Browse DSTA Academy courses</strong><small>Official Academy course catalogue</small><i className="arrow-icon" aria-hidden="true"></i></a><a href="https://team.eworkplace.dsta.gov.sg/others/SDPortal/Documents/Annual%20PDP/My%20Training/Microsoft%20Word%20-%20My%20Training%20FAQ.pdf" target="_blank" rel="noreferrer"><strong>Read My Training FAQ</strong><small>Detailed application and training-record guidance</small><i className="arrow-icon" aria-hidden="true"></i></a></div></section> : <section className="sem-embed-shell"><div className="sem-embed-heading"><div><p className="eyebrow">SEM progress made simple</p><h2>See how close you are to SEM-T or SEM-P.</h2><p>If a course is not already an approved SEM elective, check with AD(P&amp;C) before applying when you want it to earn credits. Proceed only after Academy approval.</p><div className="sem-purpose-list"><span><b>1</b>How many SEM credits you already have</span><span><b>2</b>How many more you need for SEM-T and SEM-P</span><span><b>3</b>Which courses you may still need for your track</span></div></div><a className="sem-electives-link" href="https://eworkplace.dsta.gov.sg/Academy/Pages/SEM-Electives-(internal-and-external-courses).aspx" target="_blank" rel="noreferrer">Check approved SEM electives</a></div><iframe ref={semFrame} onLoad={syncSemTheme} src={semProgressAdvisorUrl} title="SEM Progress Advisor" /></section>}</div></main>;
}

function Folders() {
  const [query, setQuery] = useState("");
  const [folders] = useState<HubFolder[]>(() => {
    if (typeof window !== "undefined" && Array.isArray(window.DIGITAL_HUB_FOLDER_DIRECTORY) && window.DIGITAL_HUB_FOLDER_DIRECTORY.length) {
      return window.DIGITAL_HUB_FOLDER_DIRECTORY;
    }
    return fallbackFolders;
  });
  const filteredFolders = useMemo(() => folders.filter((folder) => `${folder.name} ${folder.category} ${folder.description} ${folder.owner ?? ""}`.toLowerCase().includes(query.toLowerCase())), [folders, query]);
  const categories = Array.from(new Set(filteredFolders.map((folder) => folder.category)));
  const hasFolderUrl = (url: string) => Boolean(url && url !== "#" && !url.includes("PASTE_"));
  return <main><section className="page-hero folders-hero"><div className="content-shell"><p className="breadcrumb">Digital Hub <span>/</span> Folders</p><p className="eyebrow light">SharePoint document directory</p><h1>Team folders</h1><p>Go straight to the right SharePoint folder for documents, records and working materials.</p></div></section><div className="content-shell folders-workspace"><div className="folder-toolbar"><label><span className="search-icon" aria-hidden="true"></span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find a folder" aria-label="Find a SharePoint folder" /></label><p>SharePoint access permissions still apply.</p></div>{categories.map((category) => <section className="folder-group" key={category}><div className="section-heading"><div><p className="eyebrow">{category}</p><h2>{category} folders</h2></div></div><div className="folder-grid">{filteredFolders.filter((folder) => folder.category === category).map((folder) => <article className="folder-card" key={`${folder.category}-${folder.name}`}><span className="folder-icon" aria-hidden="true"></span><div><h3>{folder.name}</h3><p>{folder.description}</p>{folder.owner && <small>Maintained by {folder.owner}</small>}</div>{hasFolderUrl(folder.url) ? <a href={folder.url} target="_blank" rel="noreferrer">Open folder</a> : <span className="folder-link-unset">Link to be added</span>}</article>)}</div></section>)}{!filteredFolders.length && <div className="folder-empty"><strong>No folder found</strong><p>Try a shorter folder name or another keyword.</p></div>}<div className="curator-notice folder-note"><strong>This is a directory, not a new document library.</strong><span>Files remain in their official SharePoint folders. Edit <b>data/folder-directory.js</b> whenever a folder name or link changes.</span></div></div></main>;
}

function Tools({ siteLinks }: { siteLinks: SiteLinks }) {
  const trainingPlannerUrl = siteLinks.trainingPlanner;
  const headcountPlannerUrl = siteLinks.headcountPlanner;
  return <main><section className="page-hero tools-hero"><div className="content-shell"><p className="breadcrumb">Digital Hub <span>/</span> Tools &amp; systems</p><p className="eyebrow light">Operational workspaces</p><h1>Tools that help you act</h1><p>Specialised operational and administration workspaces available through Digital Hub.</p></div></section><div className="content-shell tools-grid live-tools-only"><article className="tool-card primary"><div className="tool-head"><span>TP</span><em>Administrator tool</em></div><p className="eyebrow">Training administration</p><h2>Training Planner</h2><p>Review SEM nominations, staff development needs and course actions from local files.</p><ul><li>Staff and course validation</li><li>SEM nomination recommendations</li><li>Clear follow-up actions</li></ul><div className="tool-meta"><span><small>Purpose</small><strong>Planning and administration</strong></span><span><small>Audience</small><strong>Authorised administrators</strong></span></div><a className="primary-button" href={trainingPlannerUrl}>Launch Training Planner</a></article><article className="tool-card primary"><div className="tool-head"><span>HC</span><em>Administrator tool</em></div><p className="eyebrow">Annual Business Plan</p><h2>Headcount Planner</h2><p>Test whether current establishment can support projected demand and prepare a transparent manpower proposal.</p><ul><li>Vacancies versus additional posts</li><li>Demand and capacity forecast</li><li>PE tier review signals</li></ul><div className="tool-meta"><span><small>Purpose</small><strong>Workforce planning</strong></span><span><small>Audience</small><strong>AD (P&amp;C) and authorised planners</strong></span></div><a className="primary-button" href={headcountPlannerUrl}>Launch Headcount Planner</a></article><div className="curator-notice"><strong>Planning support, not an approval system.</strong><span>Validate outputs against the applicable manpower, HR and finance guidance before making a formal proposal.</span></div></div></main>;
}

export default function DigitalHub() {
  const [active, setActive] = useState<Area>(() => {
    if (typeof window === "undefined") return "home";
    const requested = new URLSearchParams(window.location.search).get("area");
    const areas: Area[] = ["home", "onboarding", "folders", "movement", "training", "procurement", "security", "quality", "tools"];
    if (areas.includes(requested as Area)) return requested as Area;
    return areas.includes(window.DIGITAL_HUB_INITIAL_AREA as Area) ? window.DIGITAL_HUB_INITIAL_AREA as Area : "home";
  });
  const [siteLinks, setSiteLinks] = useState<SiteLinks>(() => defaultSiteLinks());
  const [siteRegister, setSiteRegister] = useState<Record<Area, SiteRegisterEntry>>(fallbackSiteRegister);
  const [staffMovements, setStaffMovements] = useState<StaffMovement[]>([]);
  const [movementImportedAt, setMovementImportedAt] = useState("");
  const [movementSource, setMovementSource] = useState<MovementSource>("none");
  const [movementPublishState, setMovementPublishState] = useState<MovementPublishState>({ status: "idle", message: "" });
  const [theme, setTheme] = useState<"light" | "dark">(() =>
    typeof document !== "undefined" && document.documentElement.dataset.theme === "dark" ? "dark" : "light"
  );
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("digital-hub-theme");
      const preferred = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      setTheme(saved === "dark" || saved === "light" ? saved : preferred);
    } catch (_) {
      setTheme(window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    }
  }, []);
  const loadSharedMovement = async () => {
    if (window.location.protocol === "file:") { setMovementSource("none"); return; }
    try {
      const response = await fetch("data/staff-movement.xlsx", { cache: "no-store" });
      if (!response.ok) throw new Error("Shared calendar unavailable");
      const records = parseMovementWorkbook(await response.arrayBuffer());
      setStaffMovements(records);
      setMovementImportedAt(response.headers.get("last-modified") || "");
      setMovementSource("shared");
    } catch (_) { setStaffMovements([]); setMovementImportedAt(""); setMovementSource("none"); }
  };
  useEffect(() => {
    try { const saved = JSON.parse(localStorage.getItem(MOVEMENT_STORAGE_KEY) || "null"); if (saved?.records && Array.isArray(saved.records)) { setStaffMovements(saved.records); setMovementImportedAt(saved.importedAt || ""); setMovementSource("local"); return; } } catch (_) { /* No local preview. */ }
    loadSharedMovement();
  }, []);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  useEffect(() => {
    if (window.location.protocol === "file:") return;
    fetch("data/site-links.xlsx", { cache: "no-store" })
      .then((response) => response.ok ? response.arrayBuffer() : Promise.reject())
      .then((buffer) => setSiteLinks((current) => ({ ...current, ...parseSiteLinksWorkbook(buffer) })))
      .catch(() => { /* Keep the built-in links if Excel is unavailable. */ });
  }, []);
  useEffect(() => {
    if (window.location.protocol === "file:") return;
    fetch("data/site-register.xlsx", { cache: "no-store" })
      .then((response) => response.ok ? response.arrayBuffer() : Promise.reject())
      .then((buffer) => setSiteRegister((current) => ({ ...current, ...parseSiteRegisterWorkbook(buffer) })))
      .catch(() => { /* Keep the built-in maintenance information if Excel is unavailable. */ });
  }, []);
  const toggleTheme = () => setTheme((current) => {
    const next = current === "light" ? "dark" : "light";
    try { window.localStorage.setItem("digital-hub-theme", next); } catch (_) { /* Browser storage may be restricted. */ }
    return next;
  });
  const select = (area: Area) => {
    const extension = pageExtension();
    const currentPage = window.location.pathname.split("/").pop()?.toLowerCase() || `index${extension}`;
    const dedicatedPages: Partial<Record<Area, string>> = {
      onboarding: "getting-started",
      training: "training",
      procurement: "procurement",
      security: "security-clearance",
      quality: "pmt-quality",
    };
    const destination = area === "home" ? `index${extension}` : dedicatedPages[area] ? `${dedicatedPages[area]}${extension}` : `index${extension}`;
    const dedicatedFileNames = Object.values(dedicatedPages).map((name) => `${name}${extension}`);
    const onDedicatedPage = dedicatedFileNames.includes(currentPage);
    if (currentPage !== destination && (area === "home" || Boolean(dedicatedPages[area]) || onDedicatedPage)) {
      window.location.href = area === "home" || dedicatedPages[area] ? destination : `${destination}?area=${area}`;
      return;
    }
    setActive(area);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const importMovement = async (file?: File) => {
    if (!file) return;
    const buffer = await file.arrayBuffer(), records = parseMovementWorkbook(buffer), importedAt = new Date().toISOString();
    setStaffMovements(records); setMovementImportedAt(importedAt); setMovementSource("local"); setMovementPublishState({ status: "publishing", message: "Gantt chart updated. Publishing the shared Excel list..." });
    try {
      await publishMovementWorkbook(buffer);
      try { localStorage.removeItem(MOVEMENT_STORAGE_KEY); } catch (_) {}
      setMovementSource("shared"); setMovementPublishState({ status: "shared", message: "Published successfully. The shared Excel list and PAA availability are now updated for everyone." });
    } catch (error) {
      try { localStorage.setItem(MOVEMENT_STORAGE_KEY, JSON.stringify({ records, importedAt, fileName: file.name })); } catch (_) { /* The current view remains usable. */ }
      setMovementPublishState({ status: window.location.protocol === "file:" ? "local" : "error", message: error instanceof Error ? error.message : "The chart updated, but the shared Excel file could not be overwritten." });
    }
  };
  const clearMovement = () => { try { localStorage.removeItem(MOVEMENT_STORAGE_KEY); } catch (_) {} setMovementPublishState({ status: "idle", message: "" }); loadSharedMovement(); };
  return <div className="app"><Header active={active} setActive={select} theme={theme} toggleTheme={toggleTheme} />{active === "home" && <Home setActive={select} />}{active === "onboarding" && <Onboarding setActive={select} />}{active === "folders" && <Folders />}{active === "movement" && <StaffMovementPage records={staffMovements} importedAt={movementImportedAt} source={movementSource} publishState={movementPublishState} onImport={importMovement} onClear={clearMovement} />}{active === "training" && <Training theme={theme} siteLinks={siteLinks} />}{active === "procurement" && <Procurement siteLinks={siteLinks} staffMovements={staffMovements} movementImportedAt={movementImportedAt} />}{active === "security" && <Security />}{active === "quality" && <Quality />}{active === "tools" && <Tools siteLinks={siteLinks} />}<PageGovernance entry={siteRegister[active]} /><footer><div className="content-shell"><div><strong>Digital Hub</strong><p>Curated guidance, staff resources and operational tools.</p></div><a href="data/site-register.xlsx" download>Site maintenance register</a><small>Internal use only / Official source owners retain authority; the Hub curates and directs.</small></div></footer></div>;
}
