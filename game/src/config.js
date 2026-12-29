// Frostline Curling — shared tunables for the sheet, stones and feel.
export const SHEET_W = 1280;            // canvas logical width
export const SHEET_H = 720;             // canvas logical height
export const HOUSE_CX = SHEET_W / 2;    // house centre x
export const HOUSE_CY = 190;            // house centre y (near top, target end)
export const HOUSE_R = 130;             // outer twelve-foot radius
export const RING_R = [130, 86, 48, 16];// twelve, eight, four, button
export const STONE_R = 17;              // stone body radius
export const BACK_LINE = HOUSE_CY - 110;// stones past this line are out
export const HOG_LINE = 560;            // near hog line (delivery start side)
export const SLIDE_MAX = 640;           // px a stone can travel from the hack at full power
export const TEAM_NAMES = ['Glacier Yetis', 'Ember Foxes'];
export const TEAM_COLORS = ['#5ec8ff', '#ff7a3c'];
export const TEAM_DARK = ['#1d6ea3', '#a83c12'];
export const ENDS = 6;                  // ends per match
export const STONES_PER_END = 5;        // stones per team per end
export const SCORE_TO_WIN = 12;
