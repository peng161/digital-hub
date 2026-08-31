/*
  DIGITAL HUB - PURCHASE APPROVING AUTHORITY LIST

  This is the fallback list used if the Excel directory cannot be loaded.
  Routine updates should be made in paa-directory.xlsx.

  How to update it:
  1. Keep all words inside quotation marks.
  2. Change the names after "primary" or "backup".
  3. To add another cluster, copy the complete C3-AI block, including its
     opening and closing braces, paste it after the block, and change the
     group, cluster name and PAA names.
  4. Put a comma between cluster blocks.

  Value bands:
  - upTo600 = purchases up to and including $600,000
  - upTo1m  = purchases above $600,000 and up to $1,000,000
*/

window.DIGITAL_HUB_PAA_DIRECTORY = [
  {
    group: "AI",
    cluster: "C3-AI",
    bands: {
      upTo600: {
        es: {
          primary: "ES PAA 1",
          backup: "ES PAA 2"
        },
        gebiz: {
          primary: "GeBIZ PAA 1",
          backup: "GeBIZ PAA 2"
        }
      },
      upTo1m: {
        es: {
          primary: "ES PAA 3",
          backup: "ES PAA 4"
        },
        gebiz: {
          primary: "GeBIZ PAA 3",
          backup: "GeBIZ PAA 4"
        }
      }
    }
  }
];
