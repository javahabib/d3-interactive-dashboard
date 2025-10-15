
class ForceDirectedGraph {
    constructor(selector, data, dashboardState) {
        this.container = d3.select(selector);
        this.data = data;
        this.dashboardState = dashboardState;
        
        // Set dimensions
        this.width = this.container.node().getBoundingClientRect().width;
        this.height = this.container.node().getBoundingClientRect().height;
        this.margin = { top: 30, right: 10, bottom: 10, left: 10 };
        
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
            .attr("viewBox", [0, 0, this.width, this.height])
            .classed("force-graph", true);
            
        // Add a group for zoom/pan transformations
        this.g = this.svg.append("g");
        
        // Create tooltip
        this.tooltip = d3.select("#tooltip");
        
        // Setup force simulation
        this.setupForceSimulation();
        
        // Draw visualization
        this.drawVisualization();
        
        // Setup zoom behavior
        this.setupZoom();
        
        // Add title
        this.svg.append("text")
            .attr("class", "chart-title")
            .attr("x", this.width / 2)
            .attr("y", 20)
            .attr("text-anchor", "middle")
            .text("Network Connections")
            .attr("font-size", "12px")
            .attr("font-weight", "bold");
    }
    
    /**
     * Setup the force simulation
     */
    setupForceSimulation() {
        // Make a shallow copy of the nodes array to avoid modifying the original
        this.nodes = this.data.nodes.map(d => Object.assign({}, d));
        
        // Create the link data with source/target as indices
        this.links = [];
        this.data.links.forEach(link => {
            // Find the source and target nodes
            const source = this.nodes.find(node => node.id === link.source);
            const target = this.nodes.find(node => node.id === link.target);
            
            // Only add the link if both source and target exist
            if (source && target) {
                this.links.push({
                    source: source,
                    target: target,
                    value: link.value || 1
                });
            }
        });
        
        // Create force simulation
        this.simulation = d3.forceSimulation(this.nodes)
            .force("link", d3.forceLink(this.links).id(d => d.id).distance(d => 100 / (d.value || 1)))
            .force("charge", d3.forceManyBody().strength(-200))
            .force("center", d3.forceCenter(this.width / 2, this.height / 2))
            .force("collision", d3.forceCollide().radius(30))
            .on("tick", () => this.ticked());
    }
    
    /**
     * Draw the force-directed graph
     */
    drawVisualization() {
        const self = this;
        
        // Add links first (to be behind nodes)
        this.link = this.g.append("g")
            .attr("class", "links")
            .selectAll("line")
            .data(this.links)
            .enter().append("line")
            .attr("class", "link")
            .attr("stroke", "#999")
            .attr("stroke-opacity", 0.6)
            .attr("stroke-width", d => Math.sqrt(d.value));
            
        // Add nodes
        this.node = this.g.append("g")
            .attr("class", "nodes")
            .selectAll("circle")
            .data(this.nodes)
            .enter().append("circle")
            .attr("class", "node")
            .attr("r", 8)
            .attr("fill", d => this.dashboardState.colorScale(d.id))
            .attr("stroke", d => d3.color(this.dashboardState.colorScale(d.id)).darker(0.5))
            .attr("stroke-width", 1.5)
            .on("mouseover", function(event, d) {
                // Highlight the node
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("r", 12)
                    .attr("stroke-width", 2);
                
                // Highlight connected links and nodes
                self.link
                    .filter(l => l.source.id === d.id || l.target.id === d.id)
                    .transition()
                    .duration(200)
                    .attr("stroke-width", l => Math.sqrt(l.value) * 1.5)
                    .attr("stroke-opacity", 1);
                
                self.node
                    .filter(n => {
                        return self.links.some(l => 
                            (l.source.id === d.id && l.target.id === n.id) || 
                            (l.target.id === d.id && l.source.id === n.id)
                        );
                    })
                    .transition()
                    .duration(200)
                    .attr("stroke-width", 2);
                
                // Show tooltip
                self.tooltip
                    .style("opacity", 1)
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px")
                    .html(`
                        <strong>${d.name || d.id}</strong><br>
                        Connections: ${self.links.filter(l => l.source.id === d.id || l.target.id === d.id).length}
                    `);
            })
            .on("mousemove", function(event) {
                self.tooltip
                    .style("left", (event.pageX + 10) + "px")
                    .style("top", (event.pageY - 25) + "px");
            })
            .on("mouseout", function(event, d) {
                // Restore the node
                d3.select(this)
                    .transition()
                    .duration(200)
                    .attr("r", 8)
                    .attr("stroke-width", 1.5);
                
                // Restore connected links
                self.link
                    .transition()
                    .duration(200)
                    .attr("stroke-width", l => Math.sqrt(l.value))
                    .attr("stroke-opacity", 0.6);
                
                // Restore connected nodes
                self.node
                    .transition()
                    .duration(200)
                    .attr("stroke-width", 1.5);
                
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
                    window.handleElementSelection(d.id, isSelected);
                }
            })
            .call(this.setupDrag());
            
        // Add node labels
        this.label = this.g.append("g")
            .attr("class", "labels")
            .selectAll("text")
            .data(this.nodes)
            .enter().append("text")
            .attr("dy", "0.35em")
            .attr("font-size", "10px")
            .attr("text-anchor", "middle")
            .attr("pointer-events", "none")
            .text(d => d.name || d.id);
            
        // Add click handler to SVG for deselection
        this.svg.on("click", function() {
            self.resetSelection();
        });
    }
    
    /**
     * Setup the drag behavior for nodes
     */
    setupDrag() {
        return d3.drag()
            .on("start", (event, d) => {
                if (!event.active) this.simulation.alphaTarget(0.3).restart();
                d.fx = d.x;
                d.fy = d.y;
            })
            .on("drag", (event, d) => {
                d.fx = event.x;
                d.fy = event.y;
            })
            .on("end", (event, d) => {
                if (!event.active) this.simulation.alphaTarget(0);
                d.fx = null;
                d.fy = null;
            });
    }
    
    /**
     * Setup zoom behavior for the graph
     */
    setupZoom() {
        const zoom = d3.zoom()
            .scaleExtent([0.5, 5])
            .on("zoom", (event) => {
                this.g.attr("transform", event.transform);
            });
            
        this.svg.call(zoom);
        
        // Add zoom controls
        const zoomControls = this.svg.append("g")
            .attr("class", "zoom-controls")
            .attr("transform", `translate(${this.width - 60}, 40)`);
            
        zoomControls.append("rect")
            .attr("x", 0)
            .attr("y", 0)
            .attr("width", 25)
            .attr("height", 25)
            .attr("fill", "#f8f8f8")
            .attr("stroke", "#ccc")
            .attr("rx", 3)
            .on("click", () => {
                this.svg.transition()
                    .duration(750)
                    .call(zoom.scaleBy, 1.3);
            });
            
        zoomControls.append("text")
            .attr("x", 12.5)
            .attr("y", 17)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .text("+");
            
        zoomControls.append("rect")
            .attr("x", 0)
            .attr("y", 30)
            .attr("width", 25)
            .attr("height", 25)
            .attr("fill", "#f8f8f8")
            .attr("stroke", "#ccc")
            .attr("rx", 3)
            .on("click", () => {
                this.svg.transition()
                    .duration(750)
                    .call(zoom.scaleBy, 0.7);
            });
            
        zoomControls.append("text")
            .attr("x", 12.5)
            .attr("y", 47)
            .attr("text-anchor", "middle")
            .attr("font-size", "18px")
            .text("−");
            
        zoomControls.append("rect")
            .attr("x", 0)
            .attr("y", 60)
            .attr("width", 25)
            .attr("height", 25)
            .attr("fill", "#f8f8f8")
            .attr("stroke", "#ccc")
            .attr("rx", 3)
            .on("click", () => {
                this.svg.transition()
                    .duration(750)
                    .call(zoom.transform, d3.zoomIdentity);
            });
            
        zoomControls.append("text")
            .attr("x", 12.5)
            .attr("y", 77)
            .attr("text-anchor", "middle")
            .attr("font-size", "10px")
            .text("↺");
    }
    
    /**
     * Update positions on each tick of the simulation
     */
    ticked() {
        this.link
            .attr("x1", d => d.source.x)
            .attr("y1", d => d.source.y)
            .attr("x2", d => d.target.x)
            .attr("y2", d => d.target.y);
            
        this.node
            .attr("cx", d => d.x = Math.max(10, Math.min(this.width - 10, d.x)))
            .attr("cy", d => d.y = Math.max(10, Math.min(this.height - 10, d.y)));
            
        this.label
            .attr("x", d => d.x)
            .attr("y", d => d.y);
    }
    
    /**
     * Update visualization with new data
     */
    updateData(newData) {
        // Prepare the new data
        const graphData = prepareGraphData(
            newData,
            // Extract dimensions from dashboardState
            document.getElementById('force-nodes').value,
            document.getElementById('force-links').value,
            document.getElementById('force-strength').value
        );
        
        // Update data and redraw
        this.data = graphData;
        
        // Stop the current simulation
        this.simulation.stop();
        
        // Clear and initialize again
        this.initialize();
    }
    
    /**
     * Highlight elements based on selection
     */
    highlightSelection() {
        if (this.dashboardState.selectedElements.size === 0) {
            // No selection, show all elements normally
            this.node
                .classed("selected", false)
                .transition()
                .duration(300)
                .attr("opacity", 1);
                
            this.link
                .transition()
                .duration(300)
                .attr("opacity", 0.6);
                
            this.label
                .transition()
                .duration(300)
                .attr("opacity", 1);
        } else {
            // Highlight selected nodes and their links
            this.node.each((d, i, nodes) => {
                const element = d3.select(nodes[i]);
                const isSelected = this.dashboardState.selectedElements.has(d.id);
                
                element
                    .classed("selected", isSelected)
                    .transition()
                    .duration(300)
                    .attr("opacity", isSelected ? 1 : 0.3);
            });
            
            // Highlight links connected to selected nodes
            this.link.each((d, i, lines) => {
                const element = d3.select(lines[i]);
                const isSourceSelected = this.dashboardState.selectedElements.has(d.source.id);
                const isTargetSelected = this.dashboardState.selectedElements.has(d.target.id);
                const isSelected = isSourceSelected || isTargetSelected;
                
                element
                    .classed("selected", isSelected)
                    .transition()
                    .duration(300)
                    .attr("opacity", isSelected ? 0.8 : 0.2);
            });
            
            // Adjust label opacity to match nodes
            this.label.each((d, i, texts) => {
                const element = d3.select(texts[i]);
                const isSelected = this.dashboardState.selectedElements.has(d.id);
                
                element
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
        this.node
            .classed("selected", false)
            .transition()
            .duration(300)
            .attr("opacity", 1);
            
        this.link
            .classed("selected", false)
            .transition()
            .duration(300)
            .attr("opacity", 0.6);
            
        this.label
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