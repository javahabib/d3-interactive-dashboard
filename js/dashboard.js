/**
 * Main Dashboard Controller
 * Handles data loading, dimension selection, and visualization coordination
 */

// Global state for dashboard
const dashboardState = {
    data: null,
    dimensions: null,
    selectedElements: new Set(),
    filters: {},
    colorScale: null,
    categoricalDimension: null
};

// Visualization instances
let radialBarChart, chordDiagram, forceDirectedGraph, sunburstChart;

// DOM elements
const fileUpload = document.getElementById('file-upload');
const fileName = document.getElementById('file-name');
const dimensionSelection = document.getElementById('dimension-selection');
const dashboard = document.getElementById('dashboard');
const generateButton = document.getElementById('generate-dashboard');
const resetFiltersButton = document.getElementById('reset-filters');

// Initialize event listeners
function initDashboard() {
    fileUpload.addEventListener('change', handleFileUpload);
    generateButton.addEventListener('click', generateDashboard);
    resetFiltersButton.addEventListener('click', resetAllFilters);
    
    // Initialize sunburst level addition
    document.getElementById('add-sunburst-level').addEventListener('click', addSunburstLevel);
}

// Handle file upload
async function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    fileName.textContent = file.name;
    
    try {
        const fileContent = await file.text();
        dashboardState.data = JSON.parse(fileContent);
        
        // Extract dimensions from the data
        extractDimensions();
        
        // Show dimension selection panel
        dimensionSelection.style.display = 'block';
        
    } catch (error) {
        alert('Error loading file: ' + error.message);
        console.error('Error loading file:', error);
    }
}

// Extract dimensions from data
function extractDimensions() {
    if (!dashboardState.data || !dashboardState.data.length) return;
    
    // Get the first data object to extract keys
    const firstObject = dashboardState.data[0];
    dashboardState.dimensions = Object.keys(firstObject);
    
    // Populate dimension dropdowns
    populateDimensionSelectors();
}

// Populate all dimension selector dropdowns
function populateDimensionSelectors() {
    // Clear existing options
    document.querySelectorAll('select').forEach(select => {
        select.innerHTML = '';
        // Add a blank first option
        const emptyOption = document.createElement('option');
        emptyOption.value = '';
        emptyOption.textContent = '-- Select --';
        select.appendChild(emptyOption);
    });
    
    // Add options for each dimension
    dashboardState.dimensions.forEach(dimension => {
        // Determine if the dimension is numerical or categorical
        const isNumeric = isNumericDimension(dimension);
        
        // Add to all selectors with appropriate filtering
        addOptionToDimensionSelectors(dimension, isNumeric);
    });
    
    // Add first level for sunburst
    addSunburstLevel();
}

// Check if a dimension contains numeric values
function isNumericDimension(dimension) {
    return dashboardState.data.every(d => {
        const value = d[dimension];
        return value === null || value === undefined || 
               (typeof value === 'number' && !isNaN(value)) ||
               (typeof value === 'string' && !isNaN(parseFloat(value)));
    });
}

// Add options to appropriate selectors based on data type
function addOptionToDimensionSelectors(dimension, isNumeric) {
    const selectors = {
        categorical: [
            'radial-category', 
            'chord-source', 
            'chord-target', 
            'force-nodes', 
            'force-links'
        ],
        numeric: [
            'radial-value', 
            'chord-value', 
            'force-strength', 
            'sunburst-value'
        ]
    };
    
    // Loop through appropriate selectors and add option
    const targetSelectors = isNumeric ? 
        [...selectors.categorical, ...selectors.numeric] : 
        selectors.categorical;
    
    targetSelectors.forEach(selectorId => {
        const select = document.getElementById(selectorId);
        if (select) {
            const option = document.createElement('option');
            option.value = dimension;
            option.textContent = dimension;
            select.appendChild(option);
        }
    });
}

// Generate a new sunburst level selector
function addSunburstLevel() {
    const levelsContainer = document.getElementById('sunburst-levels');
    const levelCount = levelsContainer.children.length;
    
    // Create new level item
    const levelItem = document.createElement('div');
    levelItem.className = 'level-item';
    
    // Create level select
    const levelSelect = document.createElement('select');
    levelSelect.className = 'sunburst-level';
    levelSelect.dataset.level = levelCount;
    
    // Add empty option
    const emptyOption = document.createElement('option');
    emptyOption.value = '';
    emptyOption.textContent = '-- Select Level ' + (levelCount + 1) + ' --';
    levelSelect.appendChild(emptyOption);
    
    // Add dimension options (categorical only)
    dashboardState.dimensions.forEach(dimension => {
        if (!isNumericDimension(dimension)) {
            const option = document.createElement('option');
            option.value = dimension;
            option.textContent = dimension;
            levelSelect.appendChild(option);
        }
    });
    
    // Create remove button (except for first level)
    if (levelCount > 0) {
        const removeButton = document.createElement('button');
        removeButton.className = 'remove-level';
        removeButton.textContent = '×';
        removeButton.addEventListener('click', () => {
            levelsContainer.removeChild(levelItem);
        });
        levelItem.appendChild(levelSelect);
        levelItem.appendChild(removeButton);
    } else {
        levelItem.appendChild(levelSelect);
    }
    
    levelsContainer.appendChild(levelItem);
}

// Generate dashboard based on selected dimensions
function generateDashboard() {
    // Validate dimension selections
    if (!validateDimensionSelections()) {
        alert('Please select all required dimensions');
        return;
    }
    
    // Hide dimension selection and show dashboard
    dimensionSelection.style.display = 'none';
    dashboard.style.display = 'block';
    
    // Get selected dimensions
    const selectedDimensions = getSelectedDimensions();
    
    // Set up color scale based on the primary categorical dimension
    setupColorScale(selectedDimensions.radialCategory);
    
    // Initialize visualizations
    initializeVisualizations(selectedDimensions);
    
    // Set up filter controls
    setupFilterControls(selectedDimensions);
}

// Validate that all required dimensions are selected
function validateDimensionSelections() {
    // Required fields
    const requiredSelectors = [
        'radial-category', 'radial-value',
        'chord-source', 'chord-target', 'chord-value',
        'force-nodes', 'force-links',
        'sunburst-value'
    ];
    
    // Check if all required fields have values
    const allFieldsSelected = requiredSelectors.every(selector => {
        const element = document.getElementById(selector);
        return element && element.value;
    });
    
    // Check if at least one sunburst level is selected
    const sunburstLevels = document.querySelectorAll('.sunburst-level');
    const atLeastOneLevelSelected = Array.from(sunburstLevels).some(level => level.value);
    
    return allFieldsSelected && atLeastOneLevelSelected;
}

// Get all selected dimensions
function getSelectedDimensions() {
    // Get individual visualization dimensions
    const dimensions = {
        radialCategory: document.getElementById('radial-category').value,
        radialValue: document.getElementById('radial-value').value,
        
        chordSource: document.getElementById('chord-source').value,
        chordTarget: document.getElementById('chord-target').value,
        chordValue: document.getElementById('chord-value').value,
        
        forceNodes: document.getElementById('force-nodes').value,
        forceLinks: document.getElementById('force-links').value,
        forceStrength: document.getElementById('force-strength').value,
        
        sunburstValue: document.getElementById('sunburst-value').value
    };
    
    // Get sunburst hierarchy levels
    dimensions.sunburstLevels = Array.from(document.querySelectorAll('.sunburst-level'))
        .filter(level => level.value)
        .map(level => level.value);
    
    return dimensions;
}

// Setup color scale for consistent coloring across visualizations
function setupColorScale(categoryDimension) {
    dashboardState.categoricalDimension = categoryDimension;
    
    // Get unique values for the category dimension
    const uniqueValues = [...new Set(dashboardState.data.map(d => d[categoryDimension]))];
    
    // Create color scale
    dashboardState.colorScale = d3.scaleOrdinal()
        .domain(uniqueValues)
        .range(d3.schemeCategory10);
}

// Initialize all visualizations
function initializeVisualizations(dimensions) {
    // Create instances of each visualization
    radialBarChart = new RadialBarChart(
        '#radial-bar-chart',
        dashboardState.data,
        dimensions.radialCategory,
        dimensions.radialValue,
        dashboardState
    );
    
    // Prepare data for chord diagram
    const chordData = prepareChordData(
        dashboardState.data,
        dimensions.chordSource,
        dimensions.chordTarget,
        dimensions.chordValue
    );
    
    chordDiagram = new ChordDiagram(
        '#chord-diagram',
        chordData,
        dashboardState
    );
    
    // Prepare data for force directed graph
    const graphData = prepareGraphData(
        dashboardState.data,
        dimensions.forceNodes,
        dimensions.forceLinks,
        dimensions.forceStrength
    );
    
    forceDirectedGraph = new ForceDirectedGraph(
        '#force-directed-graph',
        graphData,
        dashboardState
    );
    
    // Prepare data for sunburst chart
    const sunburstData = prepareSunburstData(
        dashboardState.data,
        dimensions.sunburstLevels,
        dimensions.sunburstValue
    );
    
    sunburstChart = new SunburstChart(
        '#sunburst-chart',
        sunburstData,
        dashboardState
    );
}

// Prepare data for chord diagram
function prepareChordData(data, sourceDim, targetDim, valueDim) {
    // Get unique nodes
    const nodes = [...new Set([
        ...data.map(d => d[sourceDim]),
        ...data.map(d => d[targetDim])
    ])];
    
    // Create matrix
    const matrix = Array(nodes.length).fill().map(() => Array(nodes.length).fill(0));
    
    // Fill matrix with values
    data.forEach(d => {
        const sourceIndex = nodes.indexOf(d[sourceDim]);
        const targetIndex = nodes.indexOf(d[targetDim]);
        
        if (sourceIndex !== -1 && targetIndex !== -1) {
            const value = +d[valueDim] || 0;
            matrix[sourceIndex][targetIndex] += value;
        }
    });
    
    return { matrix, nodes };
}

// Prepare data for force directed graph
function prepareGraphData(data, nodesDim, linksDim, strengthDim) {
    // Extract unique nodes
    const uniqueNodes = [...new Set(data.map(d => d[nodesDim]))];
    
    const nodes = uniqueNodes.map(name => ({
        id: name,
        name: name
    }));
    
    // Create links
    const links = [];
    data.forEach(d => {
        const source = d[nodesDim];
        const target = d[linksDim];
        
        // Only add link if both source and target exist
        if (source && target && source !== target) {
            const value = strengthDim ? +d[strengthDim] || 1 : 1;
            links.push({
                source,
                target,
                value
            });
        }
    });
    
    return { nodes, links };
}

// Prepare data for sunburst chart
function prepareSunburstData(data, levelDimensions, valueDim) {
    // Create hierarchical structure
    const root = {
        name: "root",
        children: []
    };
    
    // Group data by hierarchy levels
    function buildHierarchy(data, levels, currentLevel = 0, currentNode = root) {
        if (currentLevel >= levels.length) return;
        
        const level = levels[currentLevel];
        const groups = d3.group(data, d => d[level]);
        
        groups.forEach((values, key) => {
            const childNode = {
                name: key,
                children: []
            };
            
            if (currentLevel === levels.length - 1) {
                // Leaf level, add value
                childNode.value = d3.sum(values, d => +d[valueDim] || 0);
            } else {
                // Continue building hierarchy
                buildHierarchy(values, levels, currentLevel + 1, childNode);
            }
            
            currentNode.children.push(childNode);
        });
    }
    
    buildHierarchy(data, levelDimensions);
    
    return root;
}

// Setup filter controls
function setupFilterControls(dimensions) {
    const filterPanel = document.getElementById('filter-options');
    filterPanel.innerHTML = '';
    
    // Add filter for radial bar dimension
    addFilterControl(filterPanel, dimensions.radialCategory, 'category');
    
    // Reset filters state
    dashboardState.filters = {};
}

// Add a filter control for a dimension
function addFilterControl(container, dimension, type) {
    const uniqueValues = [...new Set(dashboardState.data.map(d => d[dimension]))];
    
    // Create filter container
    const filterContainer = document.createElement('div');
    filterContainer.className = 'filter-item';
    
    // Create filter label
    const filterLabel = document.createElement('label');
    filterLabel.textContent = `Filter by ${dimension}:`;
    filterContainer.appendChild(filterLabel);
    
    // Create select element
    const select = document.createElement('select');
    select.id = `filter-${dimension}`;
    
    // Add default option
    const defaultOption = document.createElement('option');
    defaultOption.value = '';
    defaultOption.textContent = 'All';
    select.appendChild(defaultOption);
    
    // Add options for unique values
    uniqueValues.forEach(value => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        select.appendChild(option);
    });
    
    // Add event listener
    select.addEventListener('change', function() {
        applyFilter(dimension, this.value);
    });
    
    filterContainer.appendChild(select);
    container.appendChild(filterContainer);
}

// Apply filter to data
function applyFilter(dimension, value) {
    if (value) {
        dashboardState.filters[dimension] = value;
    } else {
        delete dashboardState.filters[dimension];
    }
    
    updateAllVisualizations();
}

// Reset all filters
function resetAllFilters() {
    // Clear filters state
    dashboardState.filters = {};
    
    // Reset all filter selects
    document.querySelectorAll('#filter-options select').forEach(select => {
        select.value = '';
    });
    
    // Reset selected elements
    dashboardState.selectedElements.clear();
    
    // Update visualizations
    updateAllVisualizations();
}

// Update all visualizations with current filters and selections
function updateAllVisualizations() {
    // Apply filters to get filtered data
    let filteredData = dashboardState.data;
    
    Object.entries(dashboardState.filters).forEach(([dimension, value]) => {
        filteredData = filteredData.filter(d => d[dimension] == value);
    });
    
    // Update each visualization
    radialBarChart && radialBarChart.updateData(filteredData);
    chordDiagram && chordDiagram.updateData(filteredData);
    forceDirectedGraph && forceDirectedGraph.updateData(filteredData);
    sunburstChart && sunburstChart.updateData(filteredData);
}

// Handle selection in any visualization
function handleElementSelection(element, isSelected) {
    if (isSelected) {
        dashboardState.selectedElements.add(element);
    } else {
        dashboardState.selectedElements.delete(element);
    }
    
    // Update all visualizations to reflect selection
    radialBarChart && radialBarChart.highlightSelection();
    chordDiagram && chordDiagram.highlightSelection();
    forceDirectedGraph && forceDirectedGraph.highlightSelection();
    sunburstChart && sunburstChart.highlightSelection();
}

// Initialize dashboard on page load
document.addEventListener('DOMContentLoaded', initDashboard);