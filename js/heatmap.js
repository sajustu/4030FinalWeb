const HEATMAP_LINES = ["U87", "MCF10A", "HEK293T", "MDA-MB-231"];
const HEATMAP_LINE_COLORS = {
  U87: "#59b2ad",
  MCF10A: "#ff8900",
  HEK293T: "#3d78a0",
  "MDA-MB-231": "#f34450"
};
const HEATMAP_INTERVAL_HOURS = 6;
const HEATMAP_ROW_HEIGHT = 16;
const HEATMAP_BIN_WIDTH = 26;
const HEATMAP_BIN_STEP = 27;
const HEATMAP_PLOT_X = 190;

let heatmapSelection = null;
let heatmapData = null;

function renderHeatmap(data) {
  const maxDuration = d3.max(data, d => d.duration_h) || 0;
  const binCount = Math.max(1, Math.floor(maxDuration / HEATMAP_INTERVAL_HOURS) + 1);
  const grouped = d3.group(data, d => d.cell_line, d => d.sequence);
  const rows = [];
  let y = 66;

  HEATMAP_LINES.forEach((cellLine, lineIndex) => {
    if (lineIndex > 0) y += 5;
    const sequences = Array.from(grouped.get(cellLine) || [])
      .sort(([a], [b]) => a.split("/").pop().localeCompare(b.split("/").pop(), undefined, { numeric: true }));

    sequences.forEach(([sequence, tracks], sequenceIndex) => {
      const buckets = d3.rollup(
        tracks,
        bucketTracks => ({
          median: d3.median(bucketTracks, d => d.max_disp),
          count: bucketTracks.length
        }),
        d => Math.min(d.durationBin, binCount - 1)
      );
      rows.push({
        cellLine,
        sequence,
        sequenceLabel: sequence.split("/").pop(),
        showLineLabel: sequenceIndex === 0,
        y,
        buckets
      });
      y += HEATMAP_ROW_HEIGHT;
    });
  });

  const summaries = rows.flatMap(row => Array.from(row.buckets.values()));
  const maxValue = d3.max(summaries, d => d.median) || 1;
  const intensity = d3.scaleLinear().domain([0, maxValue]).range([0, 1]).clamp(true);
  const cellColor = (cellLine, value) => d3.interpolateRgb("#fff", HEATMAP_LINE_COLORS[cellLine] || "#777")(intensity(value));
  const width = 780;
  const height = y + 24;
  const plotWidth = binCount * HEATMAP_BIN_STEP - (HEATMAP_BIN_STEP - HEATMAP_BIN_WIDTH);
  const legendX = HEATMAP_PLOT_X + plotWidth + 12;
  const legendWidth = Math.max(100, width - legendX - 18);
  const svg = d3.select("#heatmap").html("").append("svg")
    .attr("viewBox", [0, 0, width, height])
    .attr("role", "img")
    .attr("aria-label", "Median maximum track displacement by sequence and six-hour track-duration band");
  const tooltip = d3.select("#tooltip");

  svg.append("text")
    .attr("x", 4)
    .attr("y", 20)
    .attr("class", "heatmap-title")
    .text("Median maximum displacement by sequence and track-duration window");

  svg.append("text")
    .attr("class", "heatmap-header")
    .attr("x", 4)
    .attr("y", 57)
    .text("Cell Line");
  svg.append("text")
    .attr("class", "heatmap-header")
    .attr("x", 112)
    .attr("y", 57)
    .text("Sequence");
  svg.append("text")
    .attr("class", "heatmap-header")
    .attr("x", HEATMAP_PLOT_X + plotWidth / 2)
    .attr("y", 39)
    .attr("text-anchor", "middle")
    .text("Track Duration Window (h)");

  d3.range(binCount).forEach(bin => {
    svg.append("text")
      .attr("x", HEATMAP_PLOT_X + bin * HEATMAP_BIN_STEP + HEATMAP_BIN_WIDTH / 2)
      .attr("y", 57)
      .attr("text-anchor", "middle")
      .text(bin * HEATMAP_INTERVAL_HOURS);
  });

  const gradient = svg.append("defs").append("linearGradient")
    .attr("id", "heatmap-value-scale")
    .attr("x1", "0%")
    .attr("x2", "100%");
  gradient.append("stop").attr("offset", "0%").attr("stop-color", "#fff");
  gradient.append("stop").attr("offset", "100%").attr("stop-color", "#444");

  svg.append("text")
    .attr("class", "heatmap-header")
    .attr("x", legendX)
    .attr("y", 39)
    .text("Cell line");
  HEATMAP_LINES.forEach((cellLine, index) => {
    const legendY = 51 + index * 15;
    svg.append("rect")
      .attr("x", legendX)
      .attr("y", legendY - 8)
      .attr("width", 9)
      .attr("height", 9)
      .attr("fill", HEATMAP_LINE_COLORS[cellLine]);
    svg.append("text")
      .attr("class", "heatmap-legend-label")
      .attr("x", legendX + 13)
      .attr("y", legendY)
      .text(cellLine);
  });
  svg.append("text")
    .attr("class", "heatmap-header")
    .attr("x", legendX)
    .attr("y", 122)
    .text("Value shade (px)");
  svg.append("rect")
    .attr("x", legendX)
    .attr("y", 129)
    .attr("width", legendWidth)
    .attr("height", 8)
    .attr("fill", "url(#heatmap-value-scale)");
  svg.append("text").attr("x", legendX).attr("y", 149).text("Low");
  svg.append("text")
    .attr("x", legendX + legendWidth)
    .attr("y", 149)
    .attr("text-anchor", "end")
    .text("High");

  rows.forEach((row, rowIndex) => {
    const opacity = !heatmapSelection || heatmapSelection === row.cellLine ? 1 : 0.25;
    const rowGroup = svg.append("g").attr("opacity", opacity);

    if (row.showLineLabel) {
      rowGroup.append("text")
        .attr("class", "heatmap-line-label heatmap-row-label")
        .attr("x", 4)
        .attr("y", row.y + HEATMAP_ROW_HEIGHT / 2)
        .attr("dominant-baseline", "middle")
        .text(row.cellLine)
        .on("click", () => selectHeatmapLine(row.cellLine));
    }

    rowGroup.append("text")
      .attr("class", "heatmap-row-label")
      .attr("x", 112)
      .attr("y", row.y + HEATMAP_ROW_HEIGHT / 2)
      .attr("dominant-baseline", "middle")
      .text(row.sequenceLabel)
      .on("click", () => selectHeatmapLine(row.cellLine));

    row.buckets.forEach((summary, bin) => {
      const x = HEATMAP_PLOT_X + bin * HEATMAP_BIN_STEP;
      rowGroup.append("rect")
        .attr("class", "heatmap-cell")
        .attr("x", x)
        .attr("y", row.y)
        .attr("width", HEATMAP_BIN_WIDTH)
        .attr("height", HEATMAP_ROW_HEIGHT)
        .attr("fill", cellColor(row.cellLine, summary.median))
        .on("mousemove", event => {
          const start = bin * HEATMAP_INTERVAL_HOURS;
          tooltip.style("display", "block")
            .style("left", `${event.pageX + 12}px`)
            .style("top", `${event.pageY + 12}px`)
            .html(`<b>${row.cellLine} / ${row.sequenceLabel}</b><br>` +
              `Track duration: ${start}-${start + HEATMAP_INTERVAL_HOURS} h<br>` +
              `Median maximum displacement: ${d3.format(".1f")(summary.median)} px<br>` +
              `Tracks: ${summary.count}`);
        })
        .on("mouseleave", () => tooltip.style("display", "none"))
        .on("click", () => selectHeatmapLine(row.cellLine));
    });

    const nextRow = rows[rowIndex + 1];
    if (nextRow && nextRow.cellLine !== row.cellLine) {
      svg.append("line")
        .attr("class", "heatmap-group-rule")
        .attr("x1", 4)
        .attr("x2", HEATMAP_PLOT_X + plotWidth)
        .attr("y1", row.y + HEATMAP_ROW_HEIGHT + 2)
        .attr("y2", row.y + HEATMAP_ROW_HEIGHT + 2);
    }
  });
}

function selectHeatmapLine(cellLine) {
  heatmapSelection = cellLine;
  if (heatmapData) renderHeatmap(heatmapData);
  if (typeof window.highlightCellLine === "function") {
    window.highlightCellLine(cellLine);
  }
}

window.highlightHeatmap = cellLine => {
  heatmapSelection = cellLine;
  if (heatmapData) renderHeatmap(heatmapData);
};

d3.csv("data/tracks.csv", d => ({
  cell_line: d.cell_line,
  sequence: d.sequence,
  max_disp: +d.max_disp,
  duration_h: +d.duration_h,
  durationBin: Math.floor(+d.duration_h / HEATMAP_INTERVAL_HOURS)
})).then(data => {
  heatmapData = data;
  renderHeatmap(data);
});