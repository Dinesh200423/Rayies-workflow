import type { Department } from "@/lib/types";

/** Validated categorical slots 1 to 4 (see the dataviz skill). Colour follows the team, never its rank. */
export const DEPT_COLOR: Record<Department, string> = {
  Sales: "#257de0", Technical: "#f47230", Admin: "#00b894", "Product Execution": "#f2a600",
};
export const SERIES = { primary: "#257de0", second: "#f47230", alert: "#b3261e" };
export const CHART_TEXT = "#4d5d72";
export const CHART_GRID = "#dde3eb";
