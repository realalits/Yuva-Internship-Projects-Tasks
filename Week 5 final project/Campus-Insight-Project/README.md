# Campus Insights – Student Performance Dashboard

A responsive, accessible mini web application built with plain HTML, CSS and JavaScript (no frameworks, no libraries).

## How to run
* **Easiest:** double-click `index.html` (works in any modern browser; a backup data script is used automatically).
* **Recommended:** run a local server so the page loads `data/data.json` with `fetch()`:
  
  
  1. Open a terminal in this project folder.
2. Run: `npx serve .`
3. - Local:    http://localhost:3000
   - Network:  http://192.168.1.37:3000 

## Folder structure
```
campus-insights/
├── index.html              page structure (semantic HTML + ARIA)
├── css/style.css           layout, themes, responsive rules
├── js/app.js               data loading, filtering, sorting, charts, accessibility
├── data/data.json          static data (40 students, 5 departments, 10 months)
├── data/data.fallback.js   copy of the data for file:// use
└── docs/
    ├── wireframe.svg       wireframe of desktop and mobile layouts
    └── Project_Report.docx full project report
```

## Features
KPI cards, department bar chart (click to filter), monthly line chart, grade distribution, searchable / sortable / paginated table, CSV download, light and dark themes, keyboard and screen-reader support.
