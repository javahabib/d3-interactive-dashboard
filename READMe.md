# D3.js Interactive Dashboard

## Overview

This dashboard is a single-page, interactive, and responsive web application built entirely with **D3.js**. It visualizes user-uploaded JSON data using four coordinated charts:

- Radial Bar Chart
- Chord Diagram
- Force-Directed Graph
- Sunburst Chart

Users begin by uploading a flat JSON file. The dashboard then dynamically extracts all available dimensions (columns) and prompts the user to select the appropriate fields for each chart. Once dimensions are selected, all four visualizations are rendered and interlinked for a seamless exploratory experience.

---

## Dimension Selection Flow

1. **Upload JSON file** (array of objects with flat key-value pairs).
2. The dashboard extracts column names from the first JSON object.
3. User is prompted via dropdowns to map columns to:
   - Category and Value (for Radial Bar Chart)
   - Source and Target (for Chord and Force-Directed)
   - Group or Cluster (for Force-Directed Graph)
   - Hierarchy fields (for Sunburst Chart)
4. Once selections are made, visualizations are initialized using the specified fields.
5. Selecting any element in one visualization filters or highlights related data in the others.

---

## Preprocessing & Assumptions

- JSON must be a **flat array** of objects (no deeply nested structures).
- Hierarchy for the Sunburst is constructed using **selected fields in user-defined order**.
- Chord and Force-Directed Graphs assume the presence of valid `source`, `target`, and `value` fields.
- Minor transformations are handled in JS (e.g., aggregating hierarchical counts or node-link conversion).
- No server is required; data is processed in-browser using the FileReader API.

---

## How to Run the Dashboard Locally

1. **Clone the repository**:
   ```bash
   git clone https://github.com/yourusername/d3-dashboard.git
   cd d3-dashboard

2. **Run Liver Server**:
   Right-click on index.html file and select option "Open with live server"

---

## Technical Challenges & Design Decisions
 - No Third-Party Libraries: All charts were built from scratch using only D3.js.
 - Coordination Between Charts: A shared dashboardState and custom event system were implemented to allow interaction and filtering across all visualizations.
- Dimension Mapping: Ensuring flexibility in column selection required dynamic dropdown generation and real-time reinitialization of charts.
- Responsive Design: Each chart is rendered in a resizable SVG container to ensure usability across screen sizes.
- Sunburst Hierarchy Generation: Dynamically generating a nested hierarchy from flat data based on user-selected fields was a significant challenge, solved by recursive object tree building.
- Color Consistency: A global color scale based on categories (e.g., company/group names) is reused across visualizations to improve user comprehension.
  
---

## AI Tool Usage
- This project used ChatGPT and Copilot for guidance and code suggestions. Prompts and chat transcripts are saved in AI_prompts.txt as per the policy.