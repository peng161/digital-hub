DIGITAL HUB - SHAREPOINT ASPX EDITION

Upload this folder to SharePoint and open index.aspx. This folder contains
ASPX entry pages only. Use the separate "Digital Hub Team Site" folder for
local HTML preview.

Direct page links are also available:

  getting-started.aspx
  training.aspx
  procurement.aspx
  security-clearance.aspx
  pmt-quality.aspx

These pages share the same assets and data as the homepage, so content only
needs to be maintained once.

To update page ownership and review dates, edit:

  data/site-register.xlsx

Use the Site Register sheet for routine updates. Content owners validate the
guidance and official source; the P&C team coordinates the webpage update.
Keep controlled documents in their official repositories rather than copying
them into this site.

To update the Purchase Approving Authority list, edit this Excel workbook:

  data/paa-directory.xlsx

Keep the six column headings unchanged. On SharePoint, replace the existing
workbook and refresh the page. For local testing, use the "Test updated Excel"
button shown with the PAA lookup.

To update the authorised Acceptance Officer (AcO) list, edit:

  data/acceptance-officers.xlsx

Keep the Name, Role, Status and Notes headings unchanged. Only rows marked
Active appear on the webpage. Local testers can use "Test updated Excel" in
the goods/service receipt step.

To update the official PCFA list URL, edit:

  data/site-links.xlsx

The same workbook also controls these site addresses:

  Staff Movement
  Staff Movement source (official two-week SharePoint listing)
  Staff Development Portal (SDP)
  Training Planner
  SEM Progress Advisor

Edit only the URL column. Keep the Key values and headings unchanged. On
SharePoint, replace the existing workbook and refresh the page. The older JS
settings remain only as a safe fallback if Excel cannot be loaded.

To update the SharePoint folder directory, edit:

  data/folder-directory.js

To update the Digital Hub organisation and Find Your Team information, edit:

  data/org-directory.xlsx

For SX, edit its row in the Sub-clusters sheet to change the displayed name,
description, onboarding focus or order. Keep the stable Sub-cluster Code as SX.
Edit Huang Yiwen's row in the People sheet to change the name, appointment,
photo file or contact. Keep Scope Name as SX so the contact remains linked even
if the displayed sub-cluster name changes.

Tool page extensions are selected automatically using {pageExtension} in the
Excel workbook.

The Annual Business Plan Headcount Planner is stored at:

  tools/headcount-planner/index.aspx

It runs locally in the browser and exports its planning scenario as CSV. The
sample figures and PE tier thresholds are illustrative planning assumptions.
Validate formal proposals against the applicable manpower, HR and finance
guidance.

To add or change community photos, edit:

  assets/community/gallery-data.js

Detailed photo instructions are in:

  assets/community/PHOTO-GALLERY-GUIDE.txt

Save the file and refresh the webpage. No app rebuild is required.
Keep the folder structure unchanged when uploading it to SharePoint.
