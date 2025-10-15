/**
 * Chord Diagram Visualization
 * Displays relationships between entities as a circular layout
 */
class ChordDiagram {
    constructor(selector, data, dashboardState) {
        this.container = d3.select(selector);
        this.data = data;
        this.dashboardState = dashboardState;
        
        // Set dimensions
        this.width = this.container.node().getBoundingClientRect().width;
        this.height = this.container.node().getBoundingClientRect().height;
        this.radius = Math.min(this.width, this.height) * 0.45;
        this.innerRadius = this.radius * 0.7;
        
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
        
        // Set up chord layout
        this.chord = d3.chord()
            .padAngle(0.05)
            .sortSubgroups(d3.descending);
            
        // Draw visualization
        this.drawVisualization();
    }
    
    /**
     * Draw the chord diagram
     */
    drawVisualization() {
        const self = this;
        
        // Compute chord layout
        const chords = this.chord(this.data.matrix);
        
        // Create group for each node
        const groups = this.svg.append("g")
            .selectAll("g")
            .data(chords.groups)
            .enter().append("g");
            
        // Draw outer arcs
        const arc = d3.arc()
            .innerRadius(this.innerRadius)
            .outerRadius(this.radius);
            
        groups.append("path")
            .attr("d", arc)
            .attr("fill", d => this.dashboardState.colorScale(this.data.nodes[d.index]))
            .attr("stroke", d => d3.color(this.dashboardState.colorScale(this.data.nodes[d.index])).darker(0.5))
            .attr("stroke-width", 1)
            .attr("opacity", 1)
            .on("mouseover", function(event, d) {
                // Highlight the group
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.8)
                    .attr("stroke-width", 2);
                
                // Highlight related chords
                self.svg.selectAll(".chord")
                    .filter(cd => cd.source.index === d.index || cd.target.index === d.index)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.8);
                
                // Show tooltip
                self.tooltip
                    .style("opacity", 1)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px")
                    .html(`
                        <strong>${self.data.nodes[d.index]}</strong><br>
                        Total: ${d3.sum(self.data.matrix[d.index])}
                    `);
            })
            .on("mousemove", function(event) {
                self.tooltip
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                // Restore the group
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 1)
                    .attr("stroke-width", 1);
                
                // Restore all chords
                self.svg.selectAll(".chord")
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.7);
                
                // Hide tooltip
                self.tooltip.style("opacity", 0);
            })
            .on("click", function(event, d) {
                event.stopPropagation();
                
                // Toggle selection
                const isSelected = !d3.select(this).classed("selected");
                d3.select(this).classed("selected", isSelected);
                
                // Handle selection in main dashboard
                if (window.handleElementSelection) {
                    window.handleElementSelection(self.data.nodes[d.index], isSelected);
                }
            });
            
        // Add group labels
        groups.append("text")
            .each(d => {
                d.angle = (d.startAngle + d.endAngle) / 2;
            })
            .attr("dy", ".35em")
            .attr("transform", d => `
                rotate(${d.angle * 180 / Math.PI - 90})
                translate(${this.radius + 10})
                ${d.angle > Math.PI ? "rotate(180)" : ""}
            `)
            .attr("text-anchor", d => d.angle > Math.PI ? "end" : null)
            .text(d => this.data.nodes[d.index])
            .attr("font-size", "10px")
            .attr("fill", "#333");
            
        // Draw chords
        const ribbon = d3.ribbon()
            .radius(this.innerRadius - 1);
            
        this.svg.append("g")
            .attr("class", "ribbons")
            .selectAll("path")
            .data(chords)
            .enter().append("path")
            .attr("class", "chord")
            .attr("d", ribbon)
            .attr("fill", d => this.dashboardState.colorScale(this.data.nodes[d.source.index]))
            .attr("stroke", d => d3.color(this.dashboardState.colorScale(this.data.nodes[d.source.index])).darker(0.5))
            .attr("stroke-width", 1)
            .attr("opacity", 0.7)
            .on("mouseover", function(event, d) {
                // Highlight the chord
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.9)
                    .attr("stroke-width", 2);
                
                // Show tooltip
                self.tooltip
                    .style("opacity", 1)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px")
                    .html(`
                        <strong>${self.data.nodes[d.source.index]} → ${self.data.nodes[d.target.index]}</strong><br>
                        Value: ${d.source.value}
                    `);
            })
            .on("mousemove", function(event) {
                self.tooltip
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function() {
                // Restore the chord
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("opacity", 0.7)
                    .attr("stroke-width", 1);
                
                // Hide tooltip
                self.tooltip.style("opacity", 0);
            })
            .on("click", function(event, d) {
                event.stopPropagation();
                
                // Toggle selection
                const isSelected = !d3.select(this).classed("selected");
                d3.select(this).classed("selected", isSelected);
                
                // Handle selection in main dashboard
                if (window.handleElementSelection) {
                    window.handleElementSelection(self.data.nodes[d.source.index], isSelected);
                    window.handleElementSelection(self.data.nodes[d.target.index], isSelected);
                }
            });
            
        // Add click handler to SVG for deselection
        this.svg.on("click", function() {
            self.resetSelection();
        });
        
        // Add title
        this.svg.append("text")
            .attr("class", "chart-title")
            .attr("x", 0)
            .attr("y", -this.height / 2 + 20)
            .attr("text-anchor", "middle")
            .text("Relationships")
            .attr("font-size", "12px")
            .attr("font-weight", "bold");
    }
    
    /**
     * Update visualization with new data
     */
    updateData(newData) {
        // Data for chord diagram needs to be prepared in dashboard.js
        // So we'll just redraw the visualization
        this.drawVisualization();
    }
    
    /**
     * Highlight elements based on selection
     */
    highlightSelection() {
        if (this.dashboardState.selectedElements.size === 0) {
            // No selection, show all elements normally
            this.svg.selectAll(".chord")
                .classed("selected", false)
                .transition()
                .duration(300)
                .attr("opacity", 0.7);
                
            this.svg.selectAll("path:not(.chord)")
                .classed("selected", false)
                .transition()
                .duration(300)
                .attr("opacity", 1);
        } else {
            // Highlight selected elements
            this.svg.selectAll("path")
                .each((d, i, nodes) => {
                    const element = d3.select(nodes[i]);
                    let isSelected = false;
                    
                    if (element.classed("chord")) {
                        // For chords, check if either source or target is selected
                        isSelected = this.dashboardState.selectedElements.has(this.data.nodes[d.source.index]) || 
                                    this.dashboardState.selectedElements.has(this.data.nodes[d.target.index]);
                    } else {
                        // For arcs, check if the node is selected
                        isSelected = this.dashboardState.selectedElements.has(this.data.nodes[d.index]);
                    }
                    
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
        this.svg.selectAll("path")
            .classed("selected", false)
            .transition()
            .duration(300)
            .attr("opacity", d => d && d.hasOwnProperty('source') ? 0.7 : 1);
            
        // Clear selection in dashboard state
        this.dashboardState.selectedElements.clear();
        
        // Update all visualizations
        if (window.updateAllVisualizations) {
            window.updateAllVisualizations();
        }
    }
}