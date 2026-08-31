DIGITAL HUB - SHAREPOINT PACKAGE

For local preview, open index.html.
For SharePoint or an ASP.NET web server, use index.aspx.

Direct page links are also available:

  getting-started.html / getting-started.aspx
  training.html / training.aspx
  procurement.html / procurement.aspx
  security-clearance.html / security-clearance.aspx
  pmt-quality.html / pmt-quality.aspx

The HTML files are for local preview. Use the matching ASPX files on
SharePoint. These pages share the same assets and data as the homepage, so
content only needs to be maintained once.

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

To add or change community photos, edit:

  assets/community/gallery-data.js

Detailed photo instructions are in:

  assets/community/PHOTO-GALLERY-GUIDE.txt

Save the file and refresh the webpage. No app rebuild is required.
Keep the folder structure unchanged when uploading it to SharePoint.
