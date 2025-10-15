// sunburst.js
// D3.js Sunburst Chart Visualization - Complete Standalone Version

function SunburstChart(containerId, data, options = {}) {
  // Default configuration
  const config = {
    width: 600,
    height: 600,
    margin: 40,
    colorScheme: d3.interpolateRainbow,
    duration: 750,
    labelSize: 10,
    cornerRadius: 3,
    padAngle: 0.01,
    transitionEnabled: true,
    ...options
  };

  // Calculate actual dimensions
  const width = config.width;
  const height = config.height;
  const radius = Math.min(width, height) / 2 - config.margin;

  // Clear any existing elements
  const container = d3.select(containerId);
  container.selectAll("*").remove();

  // Create the main SVG element
  const svg = container.append("svg")
    .attr("width", width)
    .attr("height", height)
    .append("g")
    .attr("transform", `translate(${width / 2},${height / 2})`);

  // Create partition layout
  const partition = d3.partition()
    .size([2 * Math.PI, radius]);

  // Process the data
  const root = d3.hierarchy(data)
    .sum(d => d.value || 0)
    .sort((a, b) => b.value - a.value);
  
  partition(root);

  // Create color scale based on depth
  const colorScale = d => {
    if (d.depth === 0) return "transparent";
    const colors = d3.quantize(config.colorScheme, 10);
    return colors[(d.depth - 1) % colors.length];
  };

  // Arc generator
  const arc = d3.arc()
    .startAngle(d => d.x0)
    .endAngle(d => d.x1)
    .padAngle(d => config.padAngle)
    .padRadius(radius / 2)
    .innerRadius(d => d.y0)
    .outerRadius(d => d.y1 - 1)
    .cornerRadius(config.cornerRadius);

  // Add the tooltip
  const tooltip = d3.select("body").append("div")
    .attr("class", "sunburst-tooltip")
    .style("opacity", 0)
    .style("position", "absolute")
    .style("background-color", "white")
    .style("border", "1px solid #ddd")
    .style("border-radius", "4px")
    .style("padding", "10px")
    .style("pointer-events", "none")
    .style("font-family", "Arial, sans-serif")
    .style("font-size", "12px")
    .style("box-shadow", "0 4px 8px rgba(0,0,0,0.1)");

  // Create breadcrumb element
  const breadcrumb = container.append("div")
    .attr("class", "sunburst-breadcrumb")
    .style("font-family", "Arial, sans-serif")
    .style("margin-bottom", "10px")
    .style("font-size", "14px");

  // Tracks the current clicked node
  let currentRoot = root;

  // Function to update breadcrumb trail
  function updateBreadcrumb(d) {
    // Get all ancestors
    const ancestors = [];
    let current = d;
    while (current) {
      ancestors.unshift(current);
      current = current.parent;
    }

    // Reset breadcrumb
    breadcrumb.html("");

    // Add each ancestor to the trail
    ancestors.forEach((node, i) => {
      breadcrumb.append("span")
        .text(node.data.name || "Root")
        .style("cursor", i < ancestors.length - 1 ? "pointer" : "default")
        .style("color", i < ancestors.length - 1 ? "#0066cc" : "#333")
        .style("font-weight", i === ancestors.length - 1 ? "bold" : "normal")
        .on("click", () => {
          if (i < ancestors.length - 1) {
            zoomTo(node);
          }
        });

      // Add separator except for last item
      if (i < ancestors.length - 1) {
        breadcrumb.append("span")
          .html(" &raquo; ")
          .style("margin", "0 5px");
      }
    });
  }

  // Function to handle zoom
  function zoomTo(d) {
    currentRoot = d;
    
    // Update breadcrumb
    updateBreadcrumb(d);

    // Define transition
    const t = svg.transition()
      .duration(config.transitionEnabled ? config.duration : 0)
      .tween("scale", () => {
        const xd = d3.interpolate(x.domain(), [d.x0, d.x1]);
        const yd = d3.interpolate(y.domain(), [d.y0, 1]);
        const yr = d3.interpolate(y.range(), [d.y0 ? 20 : 0, radius]);
        
        return t => {
          x.domain(xd(t));
          y.domain(yd(t)).range(yr(t));
        };
      });

    // Update path shapes
    t.selectAll("path")
      .attrTween("d", d => () => arc(d));

    // Update label visibility and position
    t.selectAll("text")
      .attrTween("display", d => () => arcVisible(d) ? null : "none")
      .attrTween("transform", d => () => labelTransform(d));
  }

  // Scales for the arcs
  const x = d3.scaleLinear().range([0, 2 * Math.PI]);
  const y = d3.scaleLinear().range([0, radius]);

  // Function to check if arc segment is visible
  function arcVisible(d) {
    return d.y1 <= 3 && d.y0 >= 1 && d.x1 > d.x0;
  }

  // Function to check if label should be visible
  function labelVisible(d) {
    const deltaAngle = d.x1 - d.x0;
    return d.depth && deltaAngle > 0.05 && (d.y0 + d.y1) / 2 * deltaAngle > 10;
  }

  // Function to position the text label
  function labelTransform(d) {
    const x = (d.x0 + d.x1) / 2 * 180 / Math.PI;
    const y = (d.y0 + d.y1) / 2;
    return `rotate(${x - 90}) translate(${y},0) rotate(${x < 180 ? 0 : 180})`;
  }

  // Create arc segments
  const path = svg.append("g")
    .selectAll("path")
    .data(root.descendants().slice(1))
    .enter()
    .append("path")
    .attr("fill", d => colorScale(d))
    .attr("stroke", "white")
    .attr("d", arc)
    .attr("opacity", 0.8)
    .style("cursor", "pointer")
    .on("click", (event, d) => {
      event.stopPropagation();
      zoomTo(d);
    })
    .on("mouseover", (event, d) => {
      // Update tooltip content
      tooltip.transition()
        .duration(200)
        .style("opacity", 0.9);
      
      const percent = (100 * d.value / root.value).toPrecision(3);
      let tooltipContent = `<strong>${d.data.name}</strong><br>`;
      tooltipContent += `Value: ${d.value}<br>`;
      tooltipContent += `${percent}% of total`;
      
      tooltip.html(tooltipContent)
        .style("left", (event.pageX + 10) + "px")
        .style("top", (event.pageY - 28) + "px");
      
      // Highlight the hovered segment
      d3.select(event.currentTarget)
        .attr("opacity", 1)
        .attr("stroke-width", 2);
    })
    .on("mouseout", (event, d) => {
      // Hide tooltip
      tooltip.transition()
        .duration(500)
        .style("opacity", 0);
      
      // Remove highlight
      d3.select(event.currentTarget)
        .attr("opacity", 0.8)
        .attr("stroke-width", 1);
    });

  // Add text labels
  const text = svg.append("g")
    .selectAll("text")
    .data(root.descendants().slice(1))
    .enter()
    .append("text")
    .attr("pointer-events", "none")
    .attr("text-anchor", "middle")
    .attr("font-size", config.labelSize)
    .attr("fill", "white")
    .style("font-family", "Arial, sans-serif")
    .style("font-weight", "bold")
    .attr("dy", "0.35em")
    .attr("display", d => labelVisible(d) ? null : "none")
    .attr("transform", d => labelTransform(d))
    .text(d => d.data.name);

  // Add center circle for going back
  svg.append("circle")
    .attr("r", 40)
    .attr("fill", "#f8f8f8")
    .attr("stroke", "#ddd")
    .attr("opacity", 0.8)
    .style("cursor", "pointer")
    .on("click", () => {
      if (currentRoot !== root) {
        zoomTo(currentRoot.parent || root);
      }
    })
    .on("mouseover", function() {
      if (currentRoot !== root) {
        d3.select(this).attr("opacity", 1);
      }
    })
    .on("mouseout", function() {
      d3.select(this).attr("opacity", 0.8);
    });

  // Add center text
  svg.append("text")
    .attr("text-anchor", "middle")
    .attr("font-size", 12)
    .attr("fill", "#666")
    .style("pointer-events", "none")
    .text("Back");

  // Initialize breadcrumb
  updateBreadcrumb(root);

  // Return public API for the chart
  return {
    // Update the chart with new data
    update: function(newData) {
      const newRoot = d3.hierarchy(newData)
        .sum(d => d.value || 0)
        .sort((a, b) => b.value - a.value);
      
      partition(newRoot);
      currentRoot = newRoot;
      
      // Update arcs
      const pathUpdate = svg.select("g")
        .selectAll("path")
        .data(newRoot.descendants().slice(1));
      
      pathUpdate.exit().remove();
      
      pathUpdate.enter()
        .append("path")
        .attr("fill", d => colorScale(d))
        .attr("stroke", "white")
        .attr("d", arc)
        .attr("opacity", 0.8)
        .style("cursor", "pointer")
        .on("click", (event, d) => {
          event.stopPropagation();
          zoomTo(d);
        })
        .on("mouseover", (event, d) => {
          // Update tooltip content
          tooltip.transition()
            .duration(200)
            .style("opacity", 0.9);
          
          const percent = (100 * d.value / newRoot.value).toPrecision(3);
          let tooltipContent = `<strong>${d.data.name}</strong><br>`;
          tooltipContent += `Value: ${d.value}<br>`;
          tooltipContent += `${percent}% of total`;
          
          tooltip.html(tooltipContent)
            .style("left", (event.pageX + 10) + "px")
            .style("top", (event.pageY - 28) + "px");
          
          // Highlight the hovered segment
          d3.select(event.currentTarget)
            .attr("opacity", 1)
            .attr("stroke-width", 2);
        })
        .on("mouseout", (event, d) => {
          // Hide tooltip
          tooltip.transition()
            .duration(500)
            .style("opacity", 0);
          
          // Remove highlight
          d3.select(event.currentTarget)
            .attr("opacity", 0.8)
            .attr("stroke-width", 1);
        });
      
      pathUpdate
        .transition()
        .duration(config.transitionEnabled ? config.duration : 0)
        .attr("d", arc)
        .attr("fill", d => colorScale(d));
      
      // Update text labels
      const textUpdate = svg.select("g:nth-child(2)")
        .selectAll("text")
        .data(newRoot.descendants().slice(1));
      
      textUpdate.exit().remove();
      
      textUpdate.enter()
        .append("text")
        .attr("pointer-events", "none")
        .attr("text-anchor", "middle")
        .attr("font-size", config.labelSize)
        .attr("fill", "white")
        .style("font-family", "Arial, sans-serif")
        .style("font-weight", "bold")
        .attr("dy", "0.35em")
        .text(d => d.data.name);
      
      textUpdate
        .transition()
        .duration(config.transitionEnabled ? config.duration : 0)
        .attr("display", d => labelVisible(d) ? null : "none")
        .attr("transform", d => labelTransform(d));
      
      // Reset view
      zoomTo(newRoot);
    },
    
    // Destroy the chart and clean up
    destroy: function() {
      container.selectAll("*").remove();
      tooltip.remove();
    }
  };
}

// Sample usage:
/*
const data = {
  name: "Root",
  children: [
    {
      name: "Category A",
      children: [
        { name: "Item A1", value: 10 },
        { name: "Item A2", value: 15 }
      ]
    },
    {
      name: "Category B",
      children: [
        { name: "Item B1", value: 20 },
        { name: "Item B2", value: 25 }
      ]
    }
  ]
};

// Create the sunburst chart
const chart = createSunburst("#chart-container", data, {
  width: 600,
  height: 600,
  margin: 40,
  labelSize: 10
});
*/