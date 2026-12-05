//load the bar chart data
d3.csv("data/displacement.csv").then(function(data){
    //convert displacement values to numbers
    data.forEach(function(d){
        d.avg_disp = +d.avg_disp;
        d.median_disp = +d.median_disp;
    });
    //set chart dimensions
    const width = 600;
    const height = 200;
    const margin = {top: 20, right:50, bottom:50, left:110};

    //create the SVG
    const svg = d3.select("#barchart")
        .append("svg")
        .attr("viewBox", [0, 0, width, height]);

    //create the x-axis scale
    const x = d3.scaleLinear()
        .domain([0, 32])
        .range([margin.left, width - margin.right]);

    //create the y-axis scale
    const y = d3.scaleBand()
        .domain(data.map(d => d.cell_line))
        .range([margin.top, height - margin.bottom])
        .padding(0.25);

    //assign colors to each cell line
    const colors = d3.scaleOrdinal()
        .domain(["U87", "MCF10A", "HEK293T", "MDA-MB-231"])
        .range (["#59b2ad", "#ff8900", "#3d78a0", "#f34450"]);

    //draw the bars
    svg.selectAll("rect")
        .data(data)
        .join("rect")
        .attr("x", margin.left)
        .attr("y", d => y(d.cell_line))
        .attr("width", d => x(d.avg_disp) - margin.left)
        .attr("height", y.bandwidth())
        .attr("fill", d => colors(d.cell_line))
        .style("cursor", "pointer")
        .on("mousemove", function(event, d) {
            d3.select("#tooltip")
                .style("display", "block")
                .style("left", event.pageX + 12 + "px")
                .style("top", event.pageY + 12 + "px")
                .html("<b>" + d.cell_line + "</b><br>" +
                    "Average displacement: " + d.avg_disp.toFixed(2) + " px");
        })
        .on("mouseleave", function() {
            d3.select("#tooltip")
                .style("display", "none");
        })
        .on("click", function(event, d) {
            window.highlightCellLine(d.cell_line);

            if (typeof window.highlightHeatmap === "function") {
                window.highlightHeatmap(d.cell_line);
            }
        });

    //add displacement values beside each chart
    svg.selectAll(".bar-value")
        .data(data)
        .join("text")
        .attr("class", "bar-value")
        .attr("x", d => x(d.avg_disp) + 5)
        .attr("y", d => y(d.cell_line) + y.bandwidth() / 2)
        .attr("dominant-baseline", "middle")
        .text(d => d.avg_disp.toFixed(2));

    //draw the x-axis
    svg.append("g")
        .attr("transform", `translate(0,${height - margin.bottom})`)
        .call(d3.axisBottom(x));

    //draw the y-axis
    svg.append("g")
        .attr("transform", `translate(${margin.left},0)`)
        .call(d3.axisLeft(y));

    //add the x-axis labels
    svg.append("text")
        .attr("x", (margin.left + width - margin.right)/ 2)
        .attr("y", height - 10)
        .attr("text-anchor", "middle")
        .text("Average displacement per step (px)");

    d3.selectAll("#dashboard-legend .legend-item")
        .on("click", function() {
            const cellLine = this.dataset.line;
            window.highlightCellLine(cellLine);
            if (typeof window.highlightHeatmap === "function") {
                window.highlightHeatmap(cellLine);
            }
        });

});