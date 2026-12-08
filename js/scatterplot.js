const LINES = ["MCF10A", "HEK293T", "U87", "MDA-MB-231"];
const LINE_COLORS = {
  MCF10A: "#ff8900",
  HEK293T: "#3d78a0",
  U87: "#59b2ad",
  "MDA-MB-231": "#f34450"
};
const FLAG_COLOR = "#d62728";
const state = { threshold: 217.89, line: null, seq: null };
const PW = 300, PH = 175, M = { l: 70, r: 20, t: 30, b: 60 }, GAP = { x: 50, y: 50 };

const x = d3.scaleLog().domain([0.2, 150]).range([0, PW]);
const y = d3.scaleLog().domain([1, 600]).range([PH, 0]);
const hb = d3.hexbin().x(d => x(d.duration_h)).y(d => y(Math.max(1, d.max_disp)))
  .radius(9).extent([[0, 0], [PW, PH]]);
const tip = d3.select("#tooltip");
let data = [];

const isFlagged = d => d.max_disp > state.threshold || d.flag_duration;

function render() {
  const rows = data.filter(d => !state.seq || d.sequence === state.seq);
  const W = M.l + 2 * PW + GAP.x + M.r, H = M.t + 2 * PH + GAP.y + M.b;
  const svg = d3.select("#scatterplot").html("").append("svg").attr("viewBox", [0, 0, W, H]);

  const bins = LINES.map(l => hb(rows.filter(d => d.cell_line === l && !isFlagged(d))));
  const maxC = d3.max(bins, b => d3.max(b, h => h.length)) || 2;
  const countScale = d3.scaleSqrt().domain([1, maxC]).range([0.18, 1]).clamp(true);

  LINES.forEach((l, i) => {
    const mine = rows.filter(d => d.cell_line === l);
    const flagged = mine.filter(isFlagged);
    const g = svg.append("g")
      .attr("transform", `translate(${M.l + (i % 2) * (PW + GAP.x)},${M.t + Math.floor(i / 2) * (PH + GAP.y)})`)
      .attr("opacity", !state.line || state.line === l ? 1 : 0.25);

    g.append("text").attr("class", "panel-title").attr("y", -10)
      .text(`${l} (n=${mine.length}; ${flagged.length} flagged)`);
    g.append("g").attr("transform", `translate(0,${PH})`)
      .call(d3.axisBottom(x).tickValues([0.25, 1, 10, 100]).tickFormat(d3.format("~g")));
    g.append("g").call(d3.axisLeft(y).tickValues([1, 10, 100]).tickFormat(d3.format("~g")));

    g.selectAll("path.hex").data(bins[i]).join("path").attr("class", "hex")
      .attr("d", h => "M" + h.x + "," + h.y + hb.hexagon())
      .attr("fill", h => d3.interpolateRgb("#fff", LINE_COLORS[l])(countScale(h.length)))
      .attr("stroke", "#fff").attr("stroke-width", 0.5)
      .style("cursor", "pointer")
      .on("click", (e, h) => listTracks(h))
      .append("title").text(h => h.length + " tracks");

    g.append("line").attr("x1", 0).attr("x2", PW)
      .attr("y1", y(state.threshold)).attr("y2", y(state.threshold))
      .attr("stroke", FLAG_COLOR).attr("stroke-dasharray", "4 3");

    g.selectAll("circle.flag").data(flagged).join("circle").attr("class", "flag")
      .attr("cx", d => x(d.duration_h)).attr("cy", d => y(Math.max(1, d.max_disp)))
      .attr("r", 4).attr("fill", FLAG_COLOR).attr("stroke", "#fff").attr("stroke-width", 0.8)
      .on("mousemove", (e, d) => tip.style("display", "block")
        .style("left", e.pageX + 12 + "px").style("top", e.pageY + 12 + "px")
        .html(`<b>Track ${d.track_id}</b><br>${d.sequence}<br>Duration: ${d.duration_h.toFixed(1)} h<br>` +
              `Max displacement: ${d.max_disp.toFixed(0)} px<br>Divisions: ${d.divisions}`))
      .on("mouseleave", () => tip.style("display", "none"));
  });

  // one shared label for each axis
  svg.append("text").attr("x", M.l + (2 * PW + GAP.x) / 2).attr("y", H - 12)
    .attr("text-anchor", "middle").text("Track duration (hours, log)");
  svg.append("text").attr("transform", "rotate(-90)").attr("x", -(M.t + (2 * PH + GAP.y) / 2))
    .attr("y", 16).attr("text-anchor", "middle").text("Max displacement per step (px, log)");
}

function listTracks(bin) {
  const ul = d3.select("#track-list")
    .attr("title", "Click to close")
    .on("click", () => ul.html(""));
  ul.html("").selectAll("li").data(bin).join("li")
    .text(d => `${d.sequence} · track ${d.track_id} · ${d.duration_h.toFixed(1)} h · ${d.max_disp.toFixed(0)} px`);
}

d3.select("#threshold").on("input", function () {
  state.threshold = +this.value;
  d3.select("#threshold-value").text(Math.round(this.value));
  render();
});

// Hooks for the other views (bar chart / heatmap) to call
window.highlightCellLine = name => { state.line = name; render(); if (window.highlightPopulation) window.highlightPopulation(name); };  // null clears
window.filterToSequence = seq => { state.seq = seq; render(); };      // null clears

d3.csv("data/tracks.csv", d => ({
  cell_line: d.cell_line, sequence: d.sequence, track_id: d.track_id,
  duration_h: +d.duration_h, max_disp: +d.max_disp, divisions: +d.divisions,
  flag_duration: d.flag_duration === "True" || d.flag_duration === "true"
})).then(r => { data = r; render(); });