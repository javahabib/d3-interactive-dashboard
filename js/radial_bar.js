/**
 * Radial Bar Chart Visualization
 * Displays a circular bar chart showing values by category
 */
class RadialBarChart {
    constructor(selector, data, categoryField, valueField, dashboardState) {
        this.container = d3.select(selector);
        this.data = data;
        this.categoryField = categoryField;
        this.valueField = valueField;
        this.dashboardState = dashboardState;
        
        // Set dimensions
        this.width = this.container.node().getBoundingClientRect().width;
        this.height = this.container.node().getBoundingClientRect().height;
        this.radius = Math.min(this.width, this.height) * 0.45;
        
        this.initialize();
    }
    
    /**
     * Initialize the visualization
     */
    initialize() {
        // Clear container
        this.container.selectAll("*").remove();
        
        // Create SVG
        this.svg = this.container.append("svg")
            .attr("width", this.width)
            .attr("height", this.height)
            .append("g")
            .attr("transform", `translate(${this.width / 2}, ${this.height / 2})`);
            
        // Create tooltip
        this.tooltip = d3.select("#tooltip");
        
        // Process data for visualization
        this.processData();
        
        // Draw visualization
        this.drawVisualization();
        
        // Add interaction handlers
        this.addEventHandlers();
    }
    
    /**
     * Process data for the radial bar chart
     */
    processData() {
        // Group data by category and sum values
        const nestedData = d3.rollup(
            this.data,
            v => d3.sum(v, d => +d[this.valueField]),
            d => d[this.categoryField]
        );
        
        // Convert to array format
        this.processedData = Array.from(nestedData, ([key, value]) => ({
            category: key,
            value: value
        }));
        
        // Sort by value
        this.processedData.sort((a, b) => b.value - a.value);
    }
    
    /**
     * Draw the radial bar chart
     */
    drawVisualization() {
        const self = this;
        
        // Calculate angle for each bar
        const numBars = this.processedData.length;
        const anglePerBar = (2 * Math.PI) / numBars;
        
        // Create scales
        this.radiusScale = d3.scaleLinear()
            .domain([0, d3.max(this.processedData, d => d.value)])
            .range([0, this.radius]);
            
        // Draw axes
        this.svg.selectAll(".radial-axis")
            .data(this.processedData)
            .enter()
            .append("line")
            .attr("class", "radial-axis")
            .attr("x1", 0)
            .attr("y1", 0)
            .attr("x2", (d, i) => this.radius * Math.cos(i * anglePerBar - Math.PI / 2))
            .attr("y2", (d, i) => this.radius * Math.sin(i * anglePerBar - Math.PI / 2))
            .attr("stroke", "#ddd")
            .attr("stroke-width", 1);
        
        // Draw concentric circles
        const ticks = 5;
        const tickStep = this.radius / ticks;
        
        for (let i = 1; i <= ticks; i++) {
            this.svg.append("circle")
                .attr("cx", 0)
                .attr("cy", 0)
                .attr("r", i * tickStep)
                .attr("fill", "none")
                .attr("stroke", "#ddd")
                .attr("stroke-width", 1)
                .attr("stroke-dasharray", "2,2");
        }
        
        // Draw bars
        this.bars = this.svg.selectAll(".radial-bar")
            .data(this.processedData)
            .enter()
            .append("path")
            .attr("class", "radial-bar")
            .attr("d", (d, i) => {
                const innerRadius = 0;
                const outerRadius = this.radiusScale(d.value);
                const startAngle = i * anglePerBar;
                const endAngle = (i + 0.9) * anglePerBar; // Leave a small gap
                
                const arc = d3.arc()
                    .innerRadius(innerRadius)
                    .outerRadius(outerRadius)
                    .startAngle(startAngle - Math.PI / 2)
                    .endAngle(endAngle - Math.PI / 2);
                    
                return arc();
            })
            .attr("fill", d => this.dashboardState.colorScale(d.category))
            .attr("stroke", "#fff")
            .attr("stroke-width", 1);
            
        // Add labels
        this.svg.selectAll(".radial-label")
            .data(this.processedData)
            .enter()
            .append("text")
            .attr("class", "radial-label")
            .attr("x", (d, i) => (this.radius + 10) * Math.cos(i * anglePerBar - Math.PI / 2))
            .attr("y", (d, i) => (this.radius + 10) * Math.sin(i * anglePerBar - Math.PI / 2))
            .attr("dy", "0.35em")
            .attr("text-anchor", (d, i) => {
                const angle = i * anglePerBar - Math.PI / 2;
                // Adjust text-anchor based on position
                if (angle > -Math.PI / 2 && angle < Math.PI / 2) {
                    return "start";
                } else {
                    return "end";
                }
            })
            .text(d => d.category)
            .attr("font-size", "10px")
            .attr("fill", "#333");
            
        // Add title
        this.svg.append("text")
            .attr("class", "chart-title")
            .attr("x", 0)
            .attr("y", -this.height / 2 + 20)
            .attr("text-anchor", "middle")
            .text(`${this.valueField} by ${this.categoryField}`)
            .attr("font-size", "12px")
            .attr("font-weight", "bold");
    }
    
    /**
     * Add event handlers for interaction
     */
    addEventHandlers() {
        const self = this;
        
        this.bars
            .on("mouseover", function(event, d) {
                // Highlight the bar
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.7);
                
                // Show tooltip
                self.tooltip
                    .style("opacity", 1)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px")
                    .html(`
                        <strong>${d.category}</strong><br>
                        ${self.valueField}: ${d.value.toLocaleString()}
                    `);
            })
            .on("mousemove", function(event) {
                self.tooltip
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                // Restore the bar
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 1);
                
                // Hide tooltip
                self.tooltip
                    .style("opacity", 0);
            })
            .on("click", function(event, d) {
                event.stopPropagation();
                
                // Toggle selection
                const isSelected = !d3.select(this).classed("selected");
                d3.select(this).classed("selected", isSelected);
                
                // Handle selection in main dashboard
                if (window.handleElementSelection) {
                    window.handleElementSelection(d.category, isSelected);
                }
            });
            
        // Add click handler to SVG for deselection
        this.svg.on("click", function() {
            self.resetSelection();
        });
    }
    
    /**
     * Update visualization with new data
     */
    updateData(newData) {
        this.data = newData;
        this.processData();
        
        const self = this;
        
        // Recalculate angle for each bar
        const numBars = this.processedData.length;
        const anglePerBar = (2 * Math.PI) / numBars;
        
        // Update radius scale
        this.radiusScale = d3.scaleLinear()
            .domain([0, d3.max(this.processedData, d => d.value)])
            .range([0, this.radius]);
            
        // Update bars with transition
        const bars = this.svg.selectAll(".radial-bar")
            .data(this.processedData);
            
        // Remove old bars
        bars.exit().remove();
        
        // Update existing bars
        bars.transition()
            .duration(750)
            .attr("d", (d, i) => {
                const innerRadius = 0;
                const outerRadius = this.radiusScale(d.value);
                const startAngle = i * anglePerBar;
                const endAngle = (i + 0.9) * anglePerBar;
                
                const arc = d3.arc()
                    .innerRadius(innerRadius)
                    .outerRadius(outerRadius)
                    .startAngle(startAngle - Math.PI / 2)
                    .endAngle(endAngle - Math.PI / 2);
                    
                return arc();
            });
            
        // Add new bars
        bars.enter()
            .append("path")
            .attr("class", "radial-bar")
            .attr("d", (d, i) => {
                const innerRadius = 0;
                const outerRadius = 0; // Start from 0 for animation
                const startAngle = i * anglePerBar;
                const endAngle = (i + 0.9) * anglePerBar;
                
                const arc = d3.arc()
                    .innerRadius(innerRadius)
                    .outerRadius(outerRadius)
                    .startAngle(startAngle - Math.PI / 2)
                    .endAngle(endAngle - Math.PI / 2);
                    
                return arc();
            })
            .attr("fill", d => this.dashboardState.colorScale(d.category))
            .attr("stroke", "#fff")
            .attr("stroke-width", 1)
            .transition()
            .duration(750)
            .attr("d", (d, i) => {
                const innerRadius = 0;
                const outerRadius = this.radiusScale(d.value);
                const startAngle = i * anglePerBar;
                const endAngle = (i + 0.9) * anglePerBar;
                
                const arc = d3.arc()
                    .innerRadius(innerRadius)
                    .outerRadius(outerRadius)
                    .startAngle(startAngle - Math.PI / 2)
                    .endAngle(endAngle - Math.PI / 2);
                    
                return arc();
            });
            
        // Update event handlers for all bars
        this.bars = this.svg.selectAll(".radial-bar");
        this.addEventHandlers();
        
        // Update labels
        const labels = this.svg.selectAll(".radial-label")
            .data(this.processedData);
            
        labels.exit().remove();
        
        labels.transition()
            .duration(750)
            .attr("x", (d, i) => (this.radius + 10) * Math.cos(i * anglePerBar - Math.PI / 2))
            .attr("y", (d, i) => (this.radius + 10) * Math.sin(i * anglePerBar - Math.PI / 2))
            .attr("text-anchor", (d, i) => {
                const angle = i * anglePerBar - Math.PI / 2;
                if (angle > -Math.PI / 2 && angle < Math.PI / 2) {
                    return "start";
                } else {
                    return "end";
                }
            })
            .text(d => d.category);
            
        labels.enter()
            .append("text")
            .attr("class", "radial-label")
            .attr("x", (d, i) => (this.radius + 10) * Math.cos(i * anglePerBar - Math.PI / 2))
            .attr("y", (d, i) => (this.radius + 10) * Math.sin(i * anglePerBar - Math.PI / 2))
            .attr("dy", "0.35em")
            .attr("text-anchor", (d, i) => {
                const angle = i * anglePerBar - Math.PI / 2;
                if (angle > -Math.PI / 2 && angle < Math.PI / 2) {
                    return "start";
                } else {
                    return "end";
                }
            })
            .attr("opacity", 0)
            .text(d => d.category)
            .attr("font-size", "10px")
            .attr("fill", "#333")
            .transition()
            .duration(750)
            .attr("opacity", 1);
    }
    
    /**
     * Highlight elements based on selection
     */
    highlightSelection() {
        if (this.dashboardState.selectedElements.size === 0) {
            // No selection, show all elements normally
            this.svg.selectAll(".radial-bar")
                .classed("selected", false)
                .transition()
                .duration(300)
                .attr("opacity", 1);
        } else {
            // Highlight selected elements
            this.svg.selectAll(".radial-bar")
                .each((d, i, nodes) => {
                    const element = d3.select(nodes[i]);
                    const isSelected = this.dashboardState.selectedElements.has(d.category);
                    
                    element
                        .classed("selected", isSelected)
                        .transition()
                        .duration(300)
                        .attr("opacity", isSelected ? 1 : 0.3);
                });
        }
    }
    
    /**
     * Reset all selections
     */
    resetSelection() {
        this.svg.selectAll(".radial-bar")
            .classed("selected", false)
            .transition()
            .duration(300)
            .attr("opacity", 1);
            
        // Clear selection in dashboard state
        this.dashboardState.selectedElements.clear();
        
        // Update all visualizations
        if (window.updateAllVisualizations) {
            window.updateAllVisualizations();
        }
    }
}