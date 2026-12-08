const POP_LINES = ["U87", "MCF10A", "HEK293T", "MDA-MB-231"];
const POP_COLORS = { U87: "#59b2ad", MCF10A: "#ff8900", HEK293T: "#3d78a0", "MDA-MB-231": "#f34450" };
const POP_LABELS = { cells: "Average cells in view per sequence", divisions: "Divisions per hour (average per sequence)" };
let popData = null, popLine = null, popMetric = "cells";

function renderPopulation() {
  const W = 600, H = 260, M = { t: 16, r: 20, b: 46, l: 60 };
  const svg = d3.select("#population").html("").append("svg").attr("viewBox", [0, 0, W, H]);
  const tooltip = d3.select("#tooltip");

  // average across the sequences of each cell line, for each hour
  const series = POP_LINES.map(l => ({
    line: l,
    pts: Array.from(
      d3.rollup(popData.filter(d => d.cell_line === l), v => d3.mean(v, d => d[popMetric]), d => d.hour),
      ([hour, value]) => ({ hour, value })
    ).sort((a, b) => a.hour - b.hour)
  }));

  const x = d3.scaleLinear().domain([0, d3.max(popData, d => d.hour)]).range([M.l, W - M.r]);
  const y = d3.scaleLinear().domain([0, d3.max(series, s => d3.max(s.pts, p => p.value))]).nice()
    .range([H - M.b, M.t]);

  svg.append("g").attr("transform", `translate(0,${H - M.b})`).call(d3.axisBottom(x).ticks(8));
  svg.append("g").attr("transform", `translate(${M.l},0)`).call(d3.axisLeft(y).ticks(5));
  svg.append("text").attr("x", (M.l + W - M.r) / 2).attr("y", H - 8)
    .attr("text-anchor", "middle").text("Hours since start of recording");
  svg.append("text").attr("transform", "rotate(-90)").attr("x", -(M.t + (H - M.t - M.b) / 2))
    .attr("y", 14).attr("text-anchor", "middle").text(POP_LABELS[popMetric]);

  const line = d3.line().x(p => x(p.hour)).y(p => y(p.value));
  series.forEach(s => {
    svg.append("path").datum(s.pts).attr("d", line)
      .attr("fill", "none").attr("stroke", POP_COLORS[s.line]).attr("stroke-width", 3)
      .attr("opacity", !popLine || popLine === s.line ? 1 : 0.2)
      .style("cursor", "pointer")
      .on("click", () => {
        if (window.highlightCellLine) window.highlightCellLine(s.line);
        if (window.highlightHeatmap) window.highlightHeatmap(s.line);
      })
      .on("mousemove", e => {
        const hr = Math.round(x.invert(d3.pointer(e)[0]));
        const p = s.pts.reduce((a, b) => Math.abs(b.hour - hr) < Math.abs(a.hour - hr) ? b : a);
        tooltip.style("display", "block").style("left", e.pageX + 12 + "px").style("top", e.pageY + 12 + "px")
          .html(`<b>${s.line}</b><br>Hour ${p.hour}<br>${POP_LABELS[popMetric]}: ${p.value.toFixed(1)}`);
      })
      .on("mouseleave", () => tooltip.style("display", "none"));
  });
}

window.highlightPopulation = name => { popLine = name; if (popData) renderPopulation(); };

d3.select("#pop-metric").on("change", function () {
  popMetric = this.value;
  renderPopulation();
});

d3.csv("data/population.csv", d => ({
  cell_line: d.cell_line, sequence: d.sequence,
  hour: +d.hour, cells: +d.cells, divisions: +d.divisions
})).then(r => { popData = r; renderPopulation(); });