# Northstar Sales Dashboard

A responsive, accessible mini dashboard built using HTML, CSS and vanilla JavaScript.

## Files
- `index.html` — semantic dashboard structure
- `styles.css` — responsive layout and visual styling
- `app.js` — JSON fetching, rendering, filtering, sorting and CSV export
- `data.json` — fictional sample sales data
- `PROJECT_REPORT.md` — project documentation (200+ words)

## Run locally
`fetch()` generally needs HTTP(S), so do not open `index.html` directly using `file://`.

1. Open a terminal in this project folder.
2. Run: `npx serve .`
3. - Local:    http://localhost:3000
   - Network:  http://192.168.1.37:3000 

Alternatively, use the Live Server extension in Visual Studio Code.

## Features
- Revenue, orders, customer and conversion KPI cards
- Monthly revenue bar chart and category share chart
- Search orders by ID, customer or product
- Filter by category and status
- Sort by amount; reset filters
- Export all sample orders to CSV
- Responsive desktop, tablet and mobile layouts
- Skip link, semantic landmarks, accessible table, focus indicators and live announcements

All data is fictional and for demonstration only.
