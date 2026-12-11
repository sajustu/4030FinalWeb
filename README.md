# Explore Cell Behavior

**Live site:** https://sajustu.github.io/4030FinalWeb/

An interactive D3.js dashboard for exploring and comparing how four cell lines move and grow over time-lapse recordings of up to ~96 hours.

## Team

- Katelyn Benksy
- Stephanie Justus
- Anna Galeano
  
## Data

Tracked cells from four cell lines across multiple recording sequences (fields of view):

| Cell line  | Tracks | Sequences |
|------------|-------:|----------:|
| U87        | 592    | 4         |
| MCF10A     | 901    | 9         |
| HEK293T    | 1008   | 6         |
| MDA-MB-231 | 729    | 6         |

Each track records a cell's position over time, from which we derive per-step displacement, maximum displacement, track duration, and division events.

## Questions

1. Which cell lines move the most?
2. How do their populations change over time?
3. Is their behavior consistent across recording sequences?

## Views

All four views share one color per cell line, so a line can be followed across the whole dashboard.

| View | What it shows | Interaction |
|------|---------------|-------------|
| **Average Displacement by Cell Line** | Mean displacement per step for each line | — |
| **Cells and Divisions Over Time** | Average cells in view, or divisions per hour, per sequence by hour | Dropdown to switch metric; hover for values |
| **Find Unusual Tracks** | Hexbin density of max displacement vs. track duration (log–log), one panel per line; tracks above the threshold shown as red dots | Threshold slider (default 218 px, the 99th percentile); hover a dot for track details; click a hexagon to list its tracks |
| **Median Track Displacement by Sequence and Duration** | Heatmap of median max displacement by sequence (rows) and track-duration window (columns) | Hover for values |

## Key findings

- **U87 takes the biggest steps:** 28.76 px per step on average, more than twice MDA-MB-231's 12.38 px.
- **The fastest mover is not the fastest grower.** HEK293T grows fastest, to ~110 cells per sequence by ~55 h; MCF10A stays flat until ~60 h, then rises.
- **Low averages can hide outliers.** At the 218 px threshold, HEK293T has 0 flagged tracks, while MDA-MB-231, which has the lowest average, has 13.
- **Behavior is mostly consistent across sequences.** Comparing tracks of the same duration in the heatmap shows that the differences between lines are not caused by track length. MDA-MB-231's extreme values come from only a few sequences.

Note: recordings end at different times (HEK293T ~57 h, U87 ~72 h, the others ~96 h), so compare curve shapes rather than endpoints.

## Screencast

See final presentation video on the website or linked [here](https://github.com/sajustu/4030FinalWeb/blob/master/cpsc4030-finalpresentation-ug4.mp4)

## Process book

See the process book [here](https://github.com/sajustu/4030FinalWeb/blob/master/UG4-ProcessBook.pdf)

## AI usage

AI use documented in this folder: [here](https://github.com/sajustu/4030FinalWeb/tree/master/AI%20Use%20Documentation)
