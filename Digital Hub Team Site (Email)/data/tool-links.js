// DIGITAL HUB TOOL PAGE ADDRESSES
// The correct extension is selected automatically from the page you opened.
var DIGITAL_HUB_PAGE_EXTENSION = window.location.pathname.toLowerCase().endsWith(".aspx") ? ".aspx" : ".html";
window.DIGITAL_HUB_TOOL_LINKS = {
  trainingPlanner: "tools/training-planner/index" + DIGITAL_HUB_PAGE_EXTENSION,
  semProgressAdvisor: "tools/sem-progress-advisor/index" + DIGITAL_HUB_PAGE_EXTENSION + "?embedded=1",
  headcountPlanner: "tools/headcount-planner/index" + DIGITAL_HUB_PAGE_EXTENSION
};
