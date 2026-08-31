import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";
import { readFileSync, rmSync, writeFileSync } from "node:fs";

const outputDirectory = resolve(__dirname, "sharepoint-package");

function dedicatedEntryPages() {
  return {
    name: "digital-hub-dedicated-entry-pages",
    closeBundle() {
      const indexPath = resolve(outputDirectory, "index.html");
      const indexHtml = readFileSync(indexPath, "utf8");
      writeFileSync(resolve(outputDirectory, "index.aspx"), indexHtml);
      const pages = [
        { file: "getting-started", area: "onboarding", title: "Getting Started | Digital Hub", description: "Onboarding guidance for staff joining Digital Hub." },
        { file: "training", area: "training", title: "Training | Digital Hub", description: "Training applications, development planning and SEM guidance for Digital Hub staff." },
        { file: "procurement", area: "procurement", title: "Procurement | Digital Hub", description: "Curated procurement guidance, routing and approval contacts for Digital Hub staff." },
        { file: "security-clearance", area: "security", title: "Security Clearance | Digital Hub", description: "Security clearance preparation guidance and official sources for Digital Hub staff." },
        { file: "pmt-quality", area: "quality", title: "PMT & Quality | Digital Hub", description: "PMT, QMS and PQRL guidance and official sources for Digital Hub projects." },
      ];
      for (const page of pages) {
        const html = indexHtml
          .replace(/<title>[\s\S]*?<\/title>/, `<title>${page.title}</title>`)
          .replace(/<meta name="description" content="[^"]*"\s*\/?>/, `<meta name="description" content="${page.description}" />`)
          .replace("</head>", `    <script>window.DIGITAL_HUB_INITIAL_AREA = "${page.area}";</script>\n  </head>`);
        writeFileSync(resolve(outputDirectory, `${page.file}.html`), html);
        writeFileSync(resolve(outputDirectory, `${page.file}.aspx`), html);
      }
      const deploymentOnlyRemovals = [
        "favicon.svg",
        "file.svg",
        "globe.svg",
        "window.svg",
        "assets/mascots/monkey-onboarding-v1.png",
        "assets/mascots/monkey-staff-movement-calendar-v2.jpg",
        "assets/mascots/monkey-staff-movement-calendar.jpg",
        "assets/onboarding/dsta-building-guide 2.png",
        "assets/org-photos/puan-xue-peng.png",
        "assets/org-photos/.keep",
        "tools/.DS_Store",
        "tools/training-planner/.DS_Store",
        "tools/training-planner/.git",
        "tools/training-planner/assets/css/styles.css",
        "tools/training-planner/assets/js/app.js",
        "tools/training-planner/assets/js/csv-utils.js",
        "tools/training-planner/assets/js/recommendation-engine.js",
        "tools/training-planner/assets/js/training-budget-engine.js",
      ];
      for (const relativePath of deploymentOnlyRemovals) {
        rmSync(resolve(outputDirectory, relativePath), { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  root: resolve(__dirname, "sharepoint-src"),
  base: "./",
  plugins: [react(), dedicatedEntryPages()],
  publicDir: resolve(__dirname, "public"),
  build: {
    outDir: outputDirectory,
    emptyOutDir: true,
  },
});
