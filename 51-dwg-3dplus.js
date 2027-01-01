// ════════════════════════════════════════════════════════════════════════════
//  51-dwg-3dplus.js — v317: the 3D view as built
//  • A real model, at its mounting height, for every device that was still a
//    plain block: detectors, sounders, panels, speakers, access points, face
//    plates, lights, earthing, TV, FTTH, BMS and leak detection. Switches,
//    NVRs, ODFs, OLTs, amplifiers and rack UPSs go into the nearest rack, in
//    free U above the rack's own equipment.
//  • The raised floor as built: tile grid, pedestals seen through the deck,
//    perforated tiles, and racks and cooling standing on it. In a gas room an
//    "Add raised floor" button draws the floor only when tapped.
//  • Levels: a cable or discharge pipe runs at the ceiling (as before) or under
//    the raised floor. A pipe under the floor that joins the ceiling main is a
//    drop: its vertical length is added, an elbow is counted, it is dashed in
//    plan with a riser mark, and drawn as a riser in 3D. Nozzles on it face up.
//  • Door finish: RAL 7035 light grey by default for fire doors, RAL 1015 light
//    ivory, white, wood or any colour; seen in 3D and in the fire door BOQ.
//  Loads with Drawings, after 50. Nothing is stored until the user changes an
//  option; old drawings open and count as before.
// ════════════════════════════════════════════════════════════════════════════

// ── Small helpers ───────────────────────────────────────────────────────────
function dw3pCeil(d, x, y){
  const r = typeof dwRoomOfPt === "function" ? dwRoomOfPt(d, x, y) : null;
  if(r && Number(r.h) > 0) return Number(r.h);
  const w = typeof dwWallAt === "function" ? dwWallAt(d, x, y, 1e9) : null;
  return w && w.r && w.r.w && Number(w.r.w.h) > 0 ? Number(w.r.w.h) : d && Number(d.ch) > 0 ? Number(d.ch) : 3;
}
function _dw3pIn(x, y, p){ return typeof _dwmIn === "function" ? _dwmIn(x, y, p) : typeof _dwInPoly === "function" ? _dwInPoly(x, y, p) : false; }
// The raised floor under a point, if any.
function dw3pRfAt(d, x, y){
  return (d && d.zones || []).find(z => z.t === "rf" && (z.pts || []).length >= 6 && _dw3pIn(Number(x) || 0, Number(y) || 0, z.pts)) || null;
}
// The floor void under a point, in metres: a raised floor's height, else a gas
// room's raised-floor void, else 0.
function dw3pVoid(d, x, y){
  const rf = dw3pRfAt(d, x, y); if(rf) return (Number(rf.fh) || 600) / 1000;
  const g = (d && d.zones || []).find(z => z.t === "gas" && Number(z.rf) > 0 && (z.pts || []).length >= 6 && _dw3pIn(Number(x) || 0, Number(y) || 0, z.pts));
  return g ? Number(g.rf) : 0;
}
function dw3pIsUf(c){ return !!(c && c.lv === "uf"); }
// Where a cable or pipe under the floor runs: pipes halfway up the void,
// cables near the slab.
function dw3pUfZ(d, x, y, pipe){
  const v = dw3pVoid(d, x, y) || 0.3;
  return pipe ? Math.max(0.06, v * 0.55) : Math.max(0.05, v * 0.3);
}
function _dw3pTyped(c){ const z = Number(c.z); return c.z != null && c.z !== "" && isFinite(z) && z !== 0 ? (z < 0 ? 0.03 : z) : null; }
// A run's height away from the 3D view (for lengths): typed, under the floor, or
// under the ceiling.
function dw3pLvZ(c, d, x, y){
  const t = _dw3pTyped(c); if(t != null) return t;
  const pipe = !!(DW_CABLES[c.t] || {}).pipe;
  if(dw3pIsUf(c)) return dw3pUfZ(d, x, y, pipe);
  return dw3pCeil(d, x, y) - (pipe ? 0.25 : 0.15);
}

// ── Door finish ─────────────────────────────────────────────────────────────
const DW_DOOR_COL = {
  "7035":["RAL 7035 light grey", "#CBD0CC"],
  "1015":["RAL 1015 light ivory (beige)", "#E6D2B5"],
  "9016":["RAL 9016 traffic white", "#F1F0EA"],
  "wood":["Wood finish", "#B98A57"]};
function _dw3pHex(v){ return /^#[0-9a-fA-F]{6}$/.test(String(v || "")) ? String(v) : ""; }
function _dw3pDoorKey(o){
  if(o && DW_DOOR_COL[o.col]) return o.col;
  if(o && _dw3pHex(o.col)) return "custom";
  return o && o.fr && o.st !== "open" ? "7035" : "wood";
}
function dwDoorCol(o){ const k = _dw3pDoorKey(o); return k === "custom" ? _dw3pHex(o.col) : DW_DOOR_COL[k][1]; }
function dwDoorColName(o){ const k = _dw3pDoorKey(o); return k === "custom" ? "colour " + _dw3pHex(o.col).toUpperCase() : DW_DOOR_COL[k][0]; }
function dw3pDoorHTML(o){
  const E = _dwE; if(!E || !o || o.k === "win" || o.st === "open") return "";
  const k = o.col ? _dw3pDoorKey(o) : "", ed = E.canEdit, def = o.fr ? "RAL 7035 light grey" : "wood";
  const opts = [["", `Standard (${def})`]].concat(Object.keys(DW_DOOR_COL).map(x => [x, DW_DOOR_COL[x][0]]), [["custom", "Other colour…"]]);
  const sel = `<select aria-label="Door finish" ${ed ? `onchange="dw3pDoorCol(this.value)"` : "disabled"}>${opts.map(x => `<option value="${x[0]}" ${x[0] === k ? "selected" : ""}>${_dwEsc(x[1])}</option>`).join("")}</select>`;
  const pick = k === "custom" ? `<input type="color" aria-label="Door colour" value="${_dwEsc(_dw3pHex(o.col) || "#CBD0CC")}" ${ed ? `onchange="dw3pDoorCol(this.value)"` : "disabled"}>` : "";
  return `<div class="dw-sec"><div class="dw-sh">Door finish</div><div class="dw-grid2">${_dwFld("Colour", sel)}${pick ? _dwFld("Pick", pick) : ""}</div>
    <div class="dw-note">Seen on the leaf in 3D${o.fr ? " and written in the fire door BOQ" : ""}.</div></div>`;
}
window.dw3pDoorCol = function(v){
  const E = _dwE, o = typeof _dwSelObj === "function" ? _dwSelObj() : null;
  if(!E || !E.canEdit || !o || !E.sel || E.sel.t !== "open" || o.k === "win") return;
  const s = String(v || "");
  if(s !== "" && s !== "custom" && !DW_DOOR_COL[s] && !_dw3pHex(s)) return;
  dwEdBegin();
  if(s === "") delete o.col;
  else if(s === "custom") o.col = _dw3pHex(o.col) || "#CBD0CC";
  else o.col = s;
  dwEdChanged(); dwEdPanel();
};
let _dw3pArchProps = null;
function _dw3pHook(){
  if(!_dw3pArchProps && typeof dwArchPropsHTML === "function"){
    _dw3pArchProps = dwArchPropsHTML;
    dwArchPropsHTML = function(obj){
      const h = _dw3pArchProps(obj), E = _dwE;
      if(!E || !E.sel || E.sel.t !== "open" || !obj || obj.k === "win") return h;
      const mark = `<div class="dw-sec"><div class="dw-sh">Position</div>`, add = dw3pDoorHTML(obj) + (typeof dw3pDoorOpHTML === "function" ? dw3pDoorOpHTML(obj) : "");
      return add && h.includes(mark) ? h.replace(mark, add + mark) : h;
    };
  }
}
_dw3pHook();
if(typeof dwPropsHTML === "function"){
  const _dw3pProps = dwPropsHTML;
  dwPropsHTML = function(){ _dw3pHook(); return _dw3pProps.apply(this, arguments); };
}

// ── Device models ───────────────────────────────────────────────────────────
// Rack-mount kinds and their height in U.
const DW3P_RACKU = {nvr:2, net_sw:1, net_odf:1, ftth_olt:1, ftth_odf:2, pa_amp:2, net_ups:2};
// Kinds that stand on the floor (their model starts at 0).
const DW3P_FLOOR = new Set(["bms_ws", "tv_head", "pw_mot", "lt_post", "er_pit", "pw_fb", "dc_tile", "lk_spot", "lp_down"]);
// Kinds on the roof (their model starts at the ceiling).
const DW3P_ROOF = new Set(["lp_rod", "lp_ese"]);
// Floor-standing kinds that do not go up onto a raised floor.
// v377: gas cylinders and turnstiles do: a cylinder stood on the slab and looked sunk into the panels round it (where it stands is chosen in 137)
const DW3P_NOLIFT = /^(ugr_|acs_barrier|lk_spot|er_pit|lt_post|lp_)/;
const DW3P_KINDS = new Set(["nvr", "mon", "acs_ctrl", "ids_pir", "ids_dual", "ids_mag", "ids_glass", "ids_panel", "ids_siren", "ids_beam", "ids_panic", "ids_atg",
  "fa_smoke", "fa_heat", "fa_snd", "fa_panel", "fa_mod", "fa_asd", "pa_ceil", "pa_horn", "pa_wall", "pa_amp", "pa_mic",
  "net_ap", "net_dp", "net_sw", "net_cab", "net_odf", "net_ups", "net_tel", "dc_tile", "dc_epo",
  "pw_s1", "pw_s2", "pw_sups", "pw_sind", "pw_fb", "pw_fcu", "pw_iso", "pw_ac", "pw_mot", "pw_ev",
  "lt_fit", "lt_pan", "lt_lin", "lt_down", "lt_em", "lt_exit", "lt_flood", "lt_post", "lt_sw1", "lt_sw2", "lt_sw2w", "lt_dim", "lt_os", "lt_lcp",
  "tv_sat", "tv_ant", "tv_head", "tv_amp", "tv_spl", "tv_tap", "tv_out", "tv_stb",
  "nc_ctrl", "nc_desk", "nc_bed", "nc_pull", "nc_light", "nc_reset", "nc_emg",
  "bms_ws", "bms_ddc", "bms_io", "bms_ts", "bms_hs", "bms_co2", "bms_dp", "bms_mtr", "bms_vlv",
  "lk_panel", "lk_spot", "lk_gas", "lk_sov", "lk_bcn", "er_pit", "er_met", "er_tj", "er_bond", "er_spd", "lp_rod", "lp_ese", "lp_down", "lp_cnt",
  "ftth_olt", "ftth_odf", "ftth_spl", "ftth_fdb", "ftth_fat", "ftth_clo", "ftth_atb", "ftth_ont", "sup_det"]);
const DW3P_WH = "#F4F4F0", DW3P_GLOW = {glow:1};

// A unit for a 19-inch rack, its bottom at 0 and its front at +x.
function _dw3pRackUnit(K, k, D, W, H){
  const g = new THREE.Group(), fx = D / 2, dark = "#22272D";
  const body = k === "net_ups" ? "#2B3037" : k === "pa_amp" ? "#30353C" : k === "net_odf" || k === "ftth_odf" ? "#3A4048" : dark;
  K.box(g, 0, 0, 0, D, W, H, body);
  K.box(g, fx + 0.002, 0, 0, 0.004, W + 0.035, H, "#1A1E23");                       // the front panel with its ears
  if(k === "net_sw" || k === "ftth_olt"){
    const n = 24, pw = Math.min(0.014, (W * 0.7) / n);
    for(let i = 0; i < n; i++) K.box(g, fx + 0.005, -W * 0.35 + (i + 0.5) * (W * 0.7 / n), H * 0.25, 0.003, pw * 0.8, H * 0.4, "#0B0D10");
    K.box(g, fx + 0.005, W * 0.42, H * 0.3, 0.003, 0.03, H * 0.35, "#1565C0");       // uplink ports
    K.box(g, fx + 0.006, -W * 0.43, H * 0.6, 0.003, 0.006, 0.006, "#43A047", DW3P_GLOW);
  } else if(k === "net_odf" || k === "ftth_odf"){
    const n = 12 * Math.max(1, Math.round(H / 0.0445));
    for(let i = 0; i < n; i++){ const row = i % Math.max(1, Math.round(H / 0.0445)), col = Math.floor(i / Math.max(1, Math.round(H / 0.0445)));
      K.box(g, fx + 0.005, -W * 0.38 + (col + 0.5) * (W * 0.76 / 12), H * (row + 0.3) / Math.max(1, Math.round(H / 0.0445)), 0.004, 0.012, 0.012, k === "ftth_odf" ? "#43A047" : "#1E88E5"); }
  } else if(k === "nvr"){
    for(let i = 0; i < 4; i++) K.box(g, fx + 0.005, -W * 0.3 + i * W * 0.14, H * 0.15, 0.003, W * 0.12, H * 0.7, "#2F363E");   // drive bays
    K.box(g, fx + 0.006, W * 0.35, H * 0.55, 0.003, 0.006, 0.006, "#43A047", DW3P_GLOW);
    K.box(g, fx + 0.006, W * 0.38, H * 0.55, 0.003, 0.006, 0.006, "#1E88E5", DW3P_GLOW);
  } else if(k === "net_ups"){
    K.box(g, fx + 0.005, -W * 0.2, H * 0.3, 0.003, W * 0.16, H * 0.45, "#5FC3F2", DW3P_GLOW);
    K.slats(g, fx + 0.005, W * 0.15, H * 0.1, "x", W * 0.5, H * 0.8, 4, "#15191E");
  } else if(k === "pa_amp"){
    for(let i = 0; i < 4; i++) K.cyl(g, fx + 0.012, -W * 0.25 + i * W * 0.12, H * 0.5, 0.012, 0.016, "#B0B6BC", "x");
    K.box(g, fx + 0.005, W * 0.28, H * 0.35, 0.003, W * 0.18, H * 0.3, "#1F2B36");
    K.box(g, fx + 0.006, W * 0.28, H * 0.4, 0.003, W * 0.14, 0.006, "#66BB6A", DW3P_GLOW);
  }
  return g;
}
// The model of one device. Wall devices face +x with their middle at 0;
// ceiling devices hang from +0.04 (the ceiling); floor and roof ones start at 0.
function dw3pModel(K, k, col){
  const g = new THREE.Group();
  const wbox = (w, h, dp, c, x0) => K.box(g, (x0 || 0) + dp / 2 - 0.01, 0, -h / 2, dp, w, h, c);   // a box on the wall, its back at -0.01
  const face = (dp, y, z, w, h, c, o) => K.box(g, dp - 0.01 + 0.002, y, z, 0.004, w, h, c, o);     // a part on the front of a box dp deep
  const plate = (w, h, c) => wbox(w, h, 0.012, c || DW3P_WH);
  const rocker = (y, z) => K.box(g, 0.004, y, z - 0.025, 0.008, 0.026, 0.05, "#FAFAF7");
  const leds = (dp, y0, z, cs) => cs.forEach((c, i) => K.box(g, dp - 0.006, y0 + i * 0.03, z, 0.006, 0.012, 0.012, c, DW3P_GLOW));
  const panel = (w, h, dp, body, o) => {
    wbox(w, h, dp, body);
    face(dp, 0, -h / 2 + 0.008, w - 0.016, h - 0.016, o.door || body);
    if(o.disp) face(dp + 0.003, 0, h * 0.12, w * 0.55, h * 0.16, "#1F2B36");
    if(o.disp) face(dp + 0.005, 0, h * 0.17, w * 0.45, 0.008, "#80DEEA", DW3P_GLOW);
    if(o.leds) leds(dp + 0.006, -w * 0.3, h * 0.34, o.leds);
    if(o.keys) for(let r = 0; r < 3; r++) for(let c = 0; c < 4; c++) face(dp + 0.004, -w * 0.18 + c * w * 0.12, -h * 0.12 - r * h * 0.08, w * 0.08, h * 0.05, "#C9CED3");
    if(o.lock) K.cyl(g, dp + 0.004, w * 0.36, 0, 0.01, 0.012, "#B0B6BC", "x");
  };
  const ceilDisc = (r, c) => K.cyl(g, 0, 0, 0.028, r, 0.012, c || DW3P_WH);
  switch(k){
    // ── ceiling: detectors, speakers, access points, lights ──────────────
    case "fa_smoke": case "sup_det":
      ceilDisc(0.062); K.cyl(g, 0, 0, -0.016, 0.05, 0.044, DW3P_WH); K.cyl(g, 0, 0, -0.004, 0.052, 0.014, "#D5D7D3");
      K.sph(g, 0.036, 0, -0.012, 0.005, k === "sup_det" ? "#E53935" : "#E53935", "", DW3P_GLOW); break;
    case "fa_heat":
      ceilDisc(0.062); K.cyl(g, 0, 0, -0.006, 0.048, 0.034, DW3P_WH); K.sph(g, 0, 0, -0.006, 0.02, "#B0BEC5", "lo");
      K.sph(g, 0.034, 0, -0.004, 0.005, "#E53935", "", DW3P_GLOW); break;
    case "fa_asd":
      K.cyl(g, 0, 0, 0.034, 0.022, 0.006, "#E53935"); K.cyl(g, 0, 0, -0.02, 0.01, 0.054, "#E53935"); break;
    case "ids_pir": case "ids_dual": case "lt_os":
      ceilDisc(0.052); K.cyl(g, 0, 0, 0.012, 0.045, 0.016, DW3P_WH); K.sph(g, 0, 0, 0.012, k === "lt_os" ? 0.03 : 0.038, "#E8E8E2", "lo");
      if(k === "ids_dual") K.sph(g, 0.03, 0, 0.008, 0.004, "#43A047", "", DW3P_GLOW); break;
    case "ids_glass": case "ids_atg":
      ceilDisc(0.045); K.cyl(g, 0, 0, 0.012, 0.04, 0.016, DW3P_WH); K.cyl(g, 0, 0, 0.008, 0.02, 0.004, "#5A5F66"); break;
    case "pa_ceil":
      K.cyl(g, 0, 0, 0.03, 0.115, 0.01, DW3P_WH); K.cyl(g, 0, 0, 0.026, 0.098, 0.004, "#BDBDB8");
      for(let i = -3; i <= 3; i++) K.box(g, 0, i * 0.024, 0.024, 0.17 - Math.abs(i) * 0.02, 0.006, 0.002, "#9E9E9A"); break;
    case "net_ap":
      K.box(g, 0, 0, 0.008, 0.2, 0.2, 0.032, "#F7F7F5"); K.box(g, 0, 0, 0.006, 0.18, 0.18, 0.002, "#ECEDEA");
      K.sph(g, 0, 0, 0.006, 0.008, "#2196F3", "", DW3P_GLOW); break;
    case "lt_fit":
      K.box(g, 0, 0, -0.01, 1.2, 0.08, 0.05, "#ECEDEA"); K.box(g, 0, 0, -0.016, 1.18, 0.06, 0.008, "#FFFDE7", DW3P_GLOW); break;
    case "lt_pan":
      K.box(g, 0, 0, 0.012, 0.6, 0.6, 0.028, "#ECEFF1"); K.box(g, 0, 0, 0.008, 0.57, 0.57, 0.004, "#FFFDE7", DW3P_GLOW); break;
    case "lt_lin":
      K.box(g, 0, 0, -0.03, 1.5, 0.06, 0.07, "#37474F"); K.box(g, 0, 0, -0.036, 1.48, 0.04, 0.006, "#FFFDE7", DW3P_GLOW); break;
    case "lt_down":
      K.cyl(g, 0, 0, 0.032, 0.09, 0.008, DW3P_WH); K.cyl(g, 0, 0, 0.026, 0.07, 0.006, "#FFFDE7", "z", DW3P_GLOW); break;
    case "lt_em":
      K.box(g, 0, 0, -0.02, 0.32, 0.12, 0.06, DW3P_WH); K.box(g, 0, 0, -0.024, 0.28, 0.09, 0.004, "#FFFDE7", DW3P_GLOW);
      K.box(g, 0.13, 0, -0.026, 0.01, 0.01, 0.004, "#43A047", DW3P_GLOW); break;
    // ── wall: fire alarm, intruder, nurse call, leak ──────────────────────
    case "fa_panel": panel(0.45, 0.55, 0.13, "#C62828", {door:"#D32F2F", disp:1, leds:["#43A047", "#FBC02D", "#E53935", "#E53935"], keys:1, lock:1}); break;
    case "ids_panel": panel(0.3, 0.36, 0.09, "#ECEFF1", {door:"#F5F5F2", leds:["#43A047", "#FBC02D"], lock:1}); break;
    case "acs_ctrl": panel(0.35, 0.4, 0.1, "#CFD4D8", {door:"#DDE1E4", leds:["#43A047", "#1E88E5", "#FBC02D"], lock:1}); break;
    case "nc_ctrl": panel(0.3, 0.26, 0.08, DW3P_WH, {disp:1, leds:["#43A047", "#E53935"]}); break;
    case "lk_panel": panel(0.25, 0.3, 0.08, DW3P_WH, {disp:1, leds:["#43A047", "#FBC02D", "#E53935"]}); break;
    case "bms_ddc": panel(0.4, 0.5, 0.15, "#BFC5CA", {door:"#CDD2D6", leds:["#43A047", "#1E88E5"], lock:1}); break;
    case "bms_io": panel(0.2, 0.25, 0.07, "#D5DADE", {leds:["#43A047", "#FBC02D"]}); break;
    case "lt_lcp": panel(0.5, 0.7, 0.15, "#BFC5CA", {door:"#CDD2D6", leds:["#43A047"], lock:1}); break;
    case "er_spd": panel(0.3, 0.35, 0.12, "#ECEFF1", {leds:["#43A047", "#43A047", "#43A047"], lock:1});
      for(let i = 0; i < 4; i++) face(0.125, -0.07 + i * 0.045, -0.04, 0.036, 0.09, "#37474F"); break;
    case "fa_mod": wbox(0.12, 0.12, 0.05, DW3P_WH); face(0.05, 0.03, 0.03, 0.01, 0.01, "#E53935", DW3P_GLOW); break;
    case "fa_snd":
      K.cyl(g, 0.025, 0, 0, 0.06, 0.05, "#C62828", "x"); K.cyl(g, 0.052, 0, 0, 0.045, 0.006, "#7F1D1D", "x");
      K.sph(g, 0.03, 0, 0.065, 0.026, "#FFFFFF", "up", DW3P_GLOW); break;
    case "ids_siren":
      wbox(0.22, 0.3, 0.08, DW3P_WH); K.sph(g, 0.04, 0, 0.15, 0.04, "#1E88E5", "up", DW3P_GLOW);
      for(let i = 0; i < 6; i++) face(0.08, 0, -0.1 + i * 0.03, 0.15, 0.006, "#B0B6BC"); break;
    case "ids_mag":
      K.box(g, 0.006, -0.035, -0.006, 0.012, 0.05, 0.012, DW3P_WH); K.box(g, 0.006, 0.035, -0.006, 0.012, 0.05, 0.012, DW3P_WH); break;
    case "ids_beam":
      wbox(0.07, 0.25, 0.07, "#263238"); face(0.07, 0, 0.02, 0.05, 0.08, "#4E342E"); face(0.07, 0, -0.08, 0.05, 0.05, "#4E342E"); break;
    case "ids_panic": case "nc_emg":
      plate(0.086, 0.086, k === "nc_emg" ? "#ECEFF1" : "#C62828"); K.cyl(g, 0.014, 0, 0, 0.022, 0.012, k === "nc_emg" ? "#C62828" : "#ECEFF1", "x"); break;
    case "nc_reset":
      plate(0.086, 0.086); K.cyl(g, 0.014, 0, 0, 0.02, 0.01, "#43A047", "x"); break;
    case "nc_bed":
      wbox(0.26, 0.15, 0.04, DW3P_WH); K.cyl(g, 0.034, -0.06, 0, 0.018, 0.01, "#E53935", "x");
      K.cyl(g, 0.034, 0.03, 0, 0.012, 0.01, "#43A047", "x"); K.rod(g, [0.03, 0.09, -0.04], [0, 0, -1], 0.5, 0.006, "#9E9E9E"); break;
    case "nc_pull":
      plate(0.086, 0.086); K.rod(g, [0.014, 0, -0.03], [0, 0, -1], 1.0, 0.003, "#E53935");
      K.box(g, 0.014, 0, -1.08, 0.01, 0.05, 0.05, "#E53935"); break;
    case "nc_light":
      wbox(0.16, 0.08, 0.08, DW3P_WH); ["#E53935", "#FAFAFA", "#43A047"].forEach((c, i) => K.sph(g, 0.08, -0.045 + i * 0.045, 0, 0.02, c, "", DW3P_GLOW)); break;
    case "nc_desk":
      wbox(0.3, 0.22, 0.1, "#ECEFF1"); face(0.1, -0.03, -0.02, 0.18, 0.12, "#1F2B36"); face(0.104, -0.03, 0.0, 0.14, 0.006, "#80DEEA", DW3P_GLOW);
      K.box(g, 0.1, 0.11, -0.07, 0.04, 0.05, 0.16, "#37474F"); break;
    case "dc_epo":
      wbox(0.12, 0.16, 0.07, "#FBC02D"); K.cyl(g, 0.08, 0, 0, 0.024, 0.02, "#C62828", "x");
      K.box(g, 0.075, 0, -0.055, 0.04, 0.09, 0.11, "#E3F2FD", {op:0.35}); break;
    case "lk_gas": wbox(0.1, 0.14, 0.05, DW3P_WH); for(let i = 0; i < 5; i++) face(0.05, 0, -0.05 + i * 0.016, 0.06, 0.006, "#9AA1A8");
      face(0.054, 0.03, 0.05, 0.008, 0.008, "#43A047", DW3P_GLOW); break;
    case "lk_spot": K.cyl(g, 0, 0, 0, 0.038, 0.02, "#ECEFF1"); [-0.02, 0.02].forEach(y => K.cyl(g, 0, y, 0, 0.004, 0.004, "#B08D57")); break;
    case "lk_sov": case "bms_vlv":
      K.cyl(g, 0.06, 0, 0, 0.025, 0.36, "#9AA1A8", "y"); K.sph(g, 0.06, 0, 0, 0.042, "#B08D57");
      K.cyl(g, 0.06, 0, 0.04, 0.012, 0.06, "#9AA1A8"); K.box(g, 0.06, 0, 0.1, 0.1, 0.08, 0.08, k === "lk_sov" ? "#1565C0" : "#37474F"); break;
    case "lk_bcn": K.cyl(g, 0.04, 0, -0.04, 0.04, 0.03, "#37474F"); K.cyl(g, 0.04, 0, -0.01, 0.034, 0.06, "#FFB300", "z", DW3P_GLOW); break;
    // ── wall: BMS, earthing, lightning ────────────────────────────────────
    case "bms_ts": case "bms_hs": case "bms_co2":
      wbox(0.086, 0.086, 0.026, DW3P_WH); if(k !== "bms_hs") face(0.026, 0, 0.0, 0.05, 0.026, "#1F2B36");
      for(let i = 0; i < 3; i++) face(0.026, 0, -0.035 + i * 0.008, 0.05, 0.003, "#C9CED3"); break;
    case "bms_dp": wbox(0.1, 0.12, 0.06, "#ECEFF1"); [-0.025, 0.025].forEach(y => K.cyl(g, 0.03, y, -0.09, 0.005, 0.03, "#90A4AE")); face(0.06, 0, 0.01, 0.06, 0.03, "#1F2B36"); break;
    case "bms_mtr": wbox(0.1, 0.15, 0.07, "#ECEFF1"); face(0.07, 0, 0.02, 0.07, 0.035, "#1F2B36"); face(0.074, 0, 0.03, 0.05, 0.006, "#80DEEA", DW3P_GLOW); break;
    case "er_met":
      [-0.13, 0.13].forEach(y => K.box(g, 0.02, y, -0.02, 0.04, 0.03, 0.04, "#C62828")); K.box(g, 0.05, 0, -0.02, 0.01, 0.34, 0.04, "#B87333");
      for(let i = 0; i < 6; i++) K.cyl(g, 0.06, -0.1 + i * 0.04, 0, 0.006, 0.02, "#9E9E9E", "x"); break;
    case "er_tj": wbox(0.1, 0.1, 0.05, "#9E9E9E"); K.box(g, 0.05, 0, -0.01, 0.01, 0.06, 0.02, "#B87333"); break;
    case "er_bond": K.box(g, 0.01, 0, -0.02, 0.02, 0.05, 0.04, "#B87333"); K.cyl(g, 0.03, 0, 0, 0.006, 0.02, "#9E9E9E", "x"); break;
    case "er_pit": K.box(g, 0, 0, 0, 0.36, 0.36, 0.04, "#9E9A92"); K.box(g, 0, 0, 0.04, 0.3, 0.3, 0.012, "#455A64"); K.cyl(g, 0, 0, -1.2, 0.008, 1.2, "#B87333"); break;
    case "lp_rod": K.box(g, 0, 0, 0, 0.12, 0.12, 0.03, "#9E9E9E"); K.cyl(g, 0, 0, 0.03, 0.008, 1.0, "#B87333"); break;
    case "lp_ese": K.box(g, 0, 0, 0, 0.2, 0.2, 0.04, "#9E9E9E"); K.cyl(g, 0, 0, 0.04, 0.025, 2.0, "#B0B6BC"); K.cyl(g, 0, 0, 2.04, 0.04, 0.22, "#B0B6BC"); K.sph(g, 0, 0, 2.3, 0.02, "#B87333"); break;
    case "lp_down": K.box(g, 0.004, 0, 0, 0.004, 0.025, 3, "#B87333"); K.box(g, 0.006, 0, 0.5, 0.012, 0.04, 0.03, "#8D6E63"); break;   // tape and a fixing saddle
    case "lp_cnt": wbox(0.12, 0.15, 0.06, "#ECEFF1"); face(0.06, 0, 0.01, 0.06, 0.03, "#1F2B36"); break;
    // ── wall: face plates, switches, sockets ──────────────────────────────
    case "net_dp": case "net_tel": case "tv_out": {
      plate(0.086, 0.086);
      const n = k === "net_dp" ? 2 : 1;
      for(let i = 0; i < n; i++) K.box(g, 0.012, n === 2 ? -0.02 + i * 0.04 : 0, -0.008, 0.002, 0.016, 0.014, k === "tv_out" ? "#B0B6BC" : "#1A1E23");
      if(k === "tv_out") K.cyl(g, 0.014, 0.022, 0, 0.008, 0.006, "#B0B6BC", "x");
      break;
    }
    case "pw_s1": case "pw_s2": case "pw_sups": {
      const n = k === "pw_s2" ? 2 : 1, w = n === 2 ? 0.146 : 0.086;
      plate(w, 0.086, k === "pw_sups" ? "#C62828" : DW3P_WH);
      for(let i = 0; i < n; i++){ const y = n === 2 ? -0.03 + i * 0.06 : 0;
        K.cyl(g, 0.013, y, 0, 0.022, 0.004, "#E0E0DA", "x"); [-0.009, 0.009].forEach(dy => K.cyl(g, 0.0152, y + dy, 0, 0.003, 0.002, "#1A1E23", "x")); }
      break;
    }
    case "pw_sind": wbox(0.09, 0.12, 0.08, "#1E88E5"); K.box(g, 0.085, 0, -0.03, 0.02, 0.07, 0.07, "#1565C0"); break;
    case "pw_fcu": plate(0.086, 0.086); rocker(-0.02, 0.0); K.box(g, 0.014, 0.022, -0.01, 0.008, 0.02, 0.03, "#37474F"); break;
    case "lt_sw1": case "lt_sw2": case "lt_sw2w": case "lt_dim":
      plate(0.086, 0.086);
      if(k === "lt_dim") K.cyl(g, 0.016, 0, 0, 0.016, 0.014, "#ECEDEA", "x");
      else if(k === "lt_sw1") rocker(0, 0);
      else { rocker(-0.016, 0); rocker(0.016, 0); }
      break;
    case "pw_fb":   // v325: floor box with a lid, hinge and two socket outlets under it
      K.box(g, 0, 0, -0.08, 0.28, 0.28, 0.08, "#5A6168"); K.box(g, 0, 0, 0, 0.3, 0.3, 0.012, "#8D949B");
      K.box(g, 0, 0, 0.012, 0.26, 0.26, 0.002, "#6D747B"); K.box(g, -0.128, 0, 0.014, 0.012, 0.22, 0.006, "#4A5057");
      [-0.06, 0.06].forEach(y => { K.box(g, 0.05, y, 0.0135, 0.07, 0.07, 0.002, "#E9E9E4"); K.cyl(g, 0.05, y, 0.015, 0.018, 0.002, "#2B2F36"); });
      K.box(g, 0.12, 0, 0.0135, 0.03, 0.06, 0.002, "#3A3F45"); break;
    case "pw_iso": wbox(0.12, 0.15, 0.1, "#9AA1A8"); face(0.1, 0, -0.04, 0.09, 0.09, "#FBC02D"); K.box(g, 0.1, 0, -0.025, 0.02, 0.025, 0.07, "#C62828"); break;
    case "pw_ac":
      wbox(0.9, 0.3, 0.22, DW3P_WH); K.box(g, 0.2, 0, -0.14, 0.02, 0.84, 0.04, "#9AA1A8");
      K.box(g, 0.211, 0.36, 0.08, 0.004, 0.05, 0.02, "#43A047", DW3P_GLOW); break;
    case "pw_ev":
      wbox(0.3, 0.45, 0.15, DW3P_WH); face(0.15, 0, 0.06, 0.16, 0.1, "#1F2B36"); K.box(g, 0.15, 0, 0.15, 0.004, 0.2, 0.012, "#43A047", {glow:1});
      K.cyl(g, 0.16, 0, -0.12, 0.06, 0.04, "#263238", "x"); break;
    case "pw_mot":
      K.box(g, 0, 0, 0, 0.42, 0.28, 0.06, "#37474F"); K.cyl(g, 0, 0, 0.24, 0.17, 0.42, "#1565C0", "x");
      for(let i = 0; i < 5; i++) K.box(g, -0.02, 0, 0.07 + i * 0.065, 0.36, 0.36, 0.012, "#1565C0");
      K.box(g, 0, 0.18, 0.3, 0.12, 0.08, 0.1, "#0D47A1"); K.cyl(g, 0.25, 0, 0.24, 0.025, 0.08, "#9AA1A8", "x"); break;
    // ── lights on the wall and outside ────────────────────────────────────
    case "lt_exit":
      wbox(0.36, 0.16, 0.05, DW3P_WH); face(0.05, 0, -0.06, 0.32, 0.12, "#2E7D32", DW3P_GLOW); face(0.054, -0.08, -0.04, 0.05, 0.08, "#FAFAFA"); break;
    case "lt_flood":
      K.box(g, 0.03, 0, -0.03, 0.06, 0.04, 0.06, "#455A64"); K.box(g, 0.1, 0, -0.12, 0.08, 0.3, 0.24, "#37474F");
      K.box(g, 0.142, 0, -0.105, 0.004, 0.26, 0.2, "#FFFDE7", DW3P_GLOW); break;
    case "lt_post":
      K.cyl(g, 0, 0, 0, 0.1, 0.8, "#455A64"); K.cyl(g, 0, 0, 0.8, 0.095, 0.1, "#FFFDE7", "z", DW3P_GLOW); K.cyl(g, 0, 0, 0.9, 0.11, 0.03, "#37474F"); break;
    // ── sound ─────────────────────────────────────────────────────────────
    case "pa_horn":
      K.box(g, 0.02, 0, -0.04, 0.04, 0.06, 0.08, "#9AA1A8");
      [0.035, 0.05, 0.065, 0.08, 0.095, 0.11].forEach((r, i) => K.cyl(g, 0.07 + i * 0.04, 0, 0, r, 0.04, "#ECEFF1", "x")); break;
    case "pa_wall": wbox(0.18, 0.28, 0.12, "#37474F"); face(0.12, 0, -0.12, 0.16, 0.24, "#263238"); K.cyl(g, 0.115, 0, 0.02, 0.06, 0.006, "#1A1E23", "x"); break;
    case "pa_mic":
      wbox(0.2, 0.08, 0.15, "#37474F"); for(let i = 0; i < 6; i++) K.box(g, 0.15, -0.075 + i * 0.03, 0.04, 0.03, 0.02, 0.008, "#C9CED3");
      K.rod(g, [0.1, 0.05, 0.04], [0.3, 0, 0.95], 0.3, 0.005, "#1A1E23"); K.sph(g, 0.19, 0.05, 0.33, 0.015, "#1A1E23"); break;
    // ── TV and screens ────────────────────────────────────────────────────
    case "mon":   // v325: wall monitor with bezel, wall bracket, power LED and a live picture
      K.box(g, 0.01, 0, -0.3, 0.02, 0.3, 0.2, "#3A3F45"); wbox(1.0, 0.6, 0.05, "#15191E", 0.02);
      face(0.07, 0, -0.3, 0.95, 0.54, "#0E1013"); face(0.072, 0, -0.3, 0.93, 0.52, "#1E3A5F", DW3P_GLOW);
      face(0.074, -0.2, -0.2, 0.4, 0.22, "#2E5A88", DW3P_GLOW); face(0.074, 0.22, -0.38, 0.4, 0.2, "#35506E", DW3P_GLOW);
      K.box(g, 0.072, 0.44, -0.291, 0.006, 0.012, 0.008, "#43A047", DW3P_GLOW); break;      // v370: in the frame: 28 cm under it, it made the realistic model a desk monitor on its foot
    case "tv_sat":
      K.rod(g, [0, 0, 0], [1, 0, 0], 0.35, 0.02, "#9AA1A8"); K.cyl(g, 0.38, 0, 0, 0.32, 0.03, "#F2F2EE", "x");
      K.rod(g, [0.38, 0, -0.25], [0.8, 0, 0.6], 0.45, 0.008, "#9AA1A8"); K.box(g, 0.74, 0, 0.0, 0.06, 0.05, 0.05, "#37474F"); break;
    case "tv_ant":
      K.cyl(g, 0.04, 0, -0.1, 0.02, 1.2, "#9AA1A8"); K.cyl(g, 0.04, 0, 1.0, 0.01, 0.9, "#B0B6BC", "y");
      for(let i = 0; i < 7; i++) K.cyl(g, 0.04, -0.4 + i * 0.13, 1.0, 0.004, 0.45 - i * 0.03, "#B0B6BC", "x"); break;
    case "tv_amp": case "tv_spl": case "tv_tap": {
      const w = k === "tv_amp" ? 0.18 : 0.12, h = k === "tv_amp" ? 0.14 : 0.08;
      wbox(w, h, 0.04, k === "tv_amp" ? "#455A64" : "#B0B6BC");
      const n = k === "tv_amp" ? 2 : k === "tv_spl" ? 4 : 3;
      for(let i = 0; i < n; i++) K.cyl(g, 0.02, -w / 2 + (i + 0.5) * w / n, -h / 2 - 0.02, 0.006, 0.02, "#D4AF37");
      if(k === "tv_amp") face(0.04, 0, 0.03, 0.01, 0.01, "#43A047", DW3P_GLOW);
      break;
    }
    case "tv_stb":
      K.box(g, 0.1, 0, -0.08, 0.2, 0.24, 0.01, "#9AA1A8"); K.box(g, 0.1, 0, -0.07, 0.16, 0.2, 0.04, "#1A1E23");
      K.box(g, 0.181, 0.06, -0.05, 0.004, 0.02, 0.006, "#1E88E5", DW3P_GLOW); break;
    case "tv_head":
      if(typeof _dw3MdCab === "function") return _dw3MdCab(K, 0.6, 0.6, 2.0, {dark:true});
      K.box(g, 0, 0, 0, 0.6, 0.6, 2.0, "#2B3037"); break;
    // ── networks and FTTH on the wall ─────────────────────────────────────
    case "net_cab":
      wbox(0.6, 0.5, 0.45, "#2B3037"); face(0.45, 0, -0.24, 0.56, 0.46, "#30404F", {op:0.4});
      for(let i = 0; i < 4; i++) K.box(g, 0.25, 0, -0.18 + i * 0.09, 0.3, 0.44, 0.04, "#1A1E23");
      K.box(g, 0.45, 0.26, -0.05, 0.02, 0.02, 0.1, "#B0B6BC"); break;
    case "ftth_spl": wbox(0.15, 0.1, 0.04, DW3P_WH); for(let i = 0; i < 4; i++) K.cyl(g, 0.02, -0.05 + i * 0.033, -0.06, 0.003, 0.012, "#43A047"); break;
    case "ftth_fdb": wbox(0.3, 0.4, 0.1, "#ECEFF1"); face(0.1, 0, -0.18, 0.28, 0.36, "#F5F5F2"); K.box(g, 0.1, 0.12, 0.0, 0.01, 0.02, 0.05, "#90A4AE"); break;
    case "ftth_fat": wbox(0.25, 0.3, 0.08, "#ECEFF1"); for(let i = 0; i < 8; i++) K.cyl(g, 0.04, -0.1 + i * 0.028, -0.16, 0.006, 0.02, "#1E88E5"); break;
    case "ftth_clo": K.cyl(g, 0.11, 0, -0.22, 0.1, 0.42, "#263238"); K.cyl(g, 0.11, 0, -0.24, 0.115, 0.03, "#1A1E23"); K.sph(g, 0.11, 0, 0.2, 0.1, "#263238", "up"); break;
    case "ftth_atb": wbox(0.1, 0.12, 0.03, DW3P_WH); K.box(g, 0.03, 0, -0.02, 0.006, 0.012, 0.012, "#43A047"); break;
    case "ftth_ont":
      wbox(0.18, 0.13, 0.035, DW3P_WH); leds(0.04, -0.06, 0.02, ["#43A047", "#43A047", "#1E88E5", "#FBC02D"]);
      [-0.07, 0.07].forEach(y => K.rod(g, [0.02, y, 0.065], [0, 0, 1], 0.15, 0.006, "#1A1E23")); break;
    // ── data centre floor ─────────────────────────────────────────────────
    case "dc_tile":
      K.box(g, 0, 0, -0.03, 0.6, 0.6, 0.032, "#B7C0C7");
      for(let i = 0; i < 5; i++) for(let j = 0; j < 5; j++) K.box(g, -0.22 + i * 0.11, -0.22 + j * 0.11, 0.002, 0.08, 0.08, 0.001, "#5A646C");
      break;
    case "bms_ws":
      K.box(g, 0, 0, 0.71, 0.7, 1.2, 0.03, "#C49A6C"); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => K.box(g, a * 0.31, b * 0.56, 0, 0.04, 0.04, 0.71, "#6B7785"));
      [-0.25, 0.25].forEach(y => { K.box(g, -0.2, y, 0.74, 0.18, 0.18, 0.01, "#37474F"); K.box(g, -0.2, y, 0.75, 0.03, 0.04, 0.18, "#37474F");
        K.box(g, -0.18, y, 0.9, 0.03, 0.5, 0.3, "#15191E"); K.box(g, -0.162, y, 0.915, 0.004, 0.46, 0.27, "#1E3A5F"); });
      K.box(g, 0.1, 0, 0.74, 0.16, 0.44, 0.02, "#2B3037"); K.box(g, 0, 0.45, 0, 0.42, 0.2, 0.42, "#2B3037"); break;
    default: return null;
  }
  void col;
  return g;
}

// ── Rack-mount devices go into the nearest rack ─────────────────────────────
const _dw3pSlots = new WeakMap();
function _dw3pRackFor(it, d){
  const u = dwUpm(d) || 1, x = Number(it.x) || 0, y = Number(it.y) || 0, reach = 2.5 * u;
  let best = null, bd = Infinity;
  (d.items || []).forEach(r => {
    const K = dwKind(r.k); if(!K || !K.rack || r === it) return;
    if(typeof dwEnIsBox === "function" && dwEnIsBox(r)) return;
    const dd = Math.hypot((Number(r.x) || 0) - x, (Number(r.y) || 0) - y);
    if(dd <= reach && dd < bd){ bd = dd; best = r; }
  });
  return best;
}
// The highest free run of n U in a rack (its own equipment first).
function _dw3pFreeU(rack, used, n){
  const p = rack.p || {}, U = Number(p.u) || 42, busy = new Array(U + 2).fill(false);
  (p.eq || []).forEach(q => { const u0 = Math.max(1, Number(q.u) || 1), h = Math.max(1, Number(q.h) || 1); for(let i = u0; i < u0 + h && i <= U; i++) busy[i] = true; });
  (used || []).forEach(i => { if(i >= 1 && i <= U) busy[i] = true; });
  for(let top = U - 1; top - n + 1 >= 1; top--){          // the top U stays free for cable management
    let ok = true; for(let i = top - n + 1; i <= top; i++) if(busy[i]){ ok = false; break; }
    if(ok) return top - n + 1;
  }
  return 0;
}
function dw3pRackPlace(root, it, d, X, Y, K){
  const n = DW3P_RACKU[it.k]; if(!n) return false;
  const rack = _dw3pRackFor(it, d); if(!rack) return false;
  let m = _dw3pSlots.get(root); if(!m){ m = {}; _dw3pSlots.set(root, m); }
  const used = m[rack.id] || (m[rack.id] = []);
  const u0 = _dw3pFreeU(rack, used, n); if(!u0) return false;
  for(let i = u0; i < u0 + n; i++) used.push(i);
  const p = rack.p || {}, w = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000, a = (Number(rack.a) || 0) * Math.PI / 180;
  const D = Math.max(0.2, Math.min(dp - 0.18, 0.45)), lx = dp / 2 - 0.08 - D / 2, z = DW3_RK_Z0 + (u0 - 1) * 0.0445 + dw3pLift(rack, d);
  const g = _dw3pRackUnit(K, it.k, D, Math.min(0.44, w - 0.12), n * 0.0445 - 0.002);
  g.position.set(X(Number(rack.x) || 0) + Math.cos(a) * lx, Y(Number(rack.y) || 0) + Math.sin(a) * lx, z);
  g.rotation.z = a;
  root.add(g);
  return true;
}

// ── Equipment stands on the raised floor ────────────────────────────────────
function dw3pLift(it, d){
  if(!it || !d || DW3P_NOLIFT.test(it.k)) return 0;
  const rf = dw3pRfAt(d, it.x, it.y);
  return rf ? (Number(rf.fh) || 600) / 1000 : 0;
}
function _dw3pIsFloorItem(it){
  const K = dwKind(it.k); if(!K) return false;
  if(K.rack) return !(typeof dwEnIsBox === "function" && dwEnIsBox(it));      // wall and pole boxes stay where they are
  if(DW3P_FLOOR.has(it.k)) return true;
  const S = typeof dwMdSize === "function" ? dwMdSize(it) : null;
  return !!(S && !S.sym && !S.wall);
}

if(typeof dw3MdItem === "function"){
  const _dw3pMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    const S = typeof _dw3 !== "undefined" ? _dw3 : null, d = S && S.d;
    if(!d || typeof _dw3MdKit !== "function") return _dw3pMdItem(root, it, X, Y, mat);
    const K = _dw3MdKit(mat), n0 = root.children.length;
    if(DW3P_RACKU[it.k] && dw3pRackPlace(root, it, d, X, Y, K)) return true;
    if(_dw3pMdItem(root, it, X, Y, mat)){
      const lift = dw3pLift(it, d);
      if(lift > 0 && root.children.length > n0){
        const g = root.children[root.children.length - 1];
        if(g && g.position && g.position.z < 0.02) g.position.z += lift;
      }
      return true;
    }
    if(!DW3P_KINDS.has(it.k)) return false;
    const Kd = dwKind(it.k); if(!Kd) return false;
    const x = Number(it.x) || 0, y = Number(it.y) || 0, ce = dw3pCeil(d, x, y);
    if(DW3P_RACKU[it.k]){        // no rack near: a unit on a wall shelf
      const u = _dw3pRackUnit(K, it.k, 0.35, 0.44, DW3P_RACKU[it.k] * 0.0445 - 0.002);
      K.box(u, -0.02, 0, -0.012, 0.42, 0.48, 0.012, "#9AA1A8");
      u.position.set(X(x), Y(y), typeof DW3_WALL !== "undefined" && DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 1.5);
      u.rotation.z = (Number(it.a) || 0) * Math.PI / 180; root.add(u);
      return true;
    }
    const g = dw3pModel(K, it.k, DW_SYS[Kd.sys] ? DW_SYS[Kd.sys].c : "#90A4AE"); if(!g) return false;
    let z;
    if(DW3P_FLOOR.has(it.k)) z = it.k === "lk_spot" || it.k === "er_pit" || it.k === "lt_post" || it.k === "lp_down" ? 0 : dw3pLift(it, d);
    else if(DW3P_ROOF.has(it.k)) z = (typeof dwhRoofZ === "function" && dwhRoofZ(d, x, y)) || ce;   // v326: on the roof when the room has one
    else if(typeof DW3_CEIL !== "undefined" && DW3_CEIL.has(it.k)) z = ce - 0.04;
    else z = typeof DW3_WALL !== "undefined" && DW3_WALL[it.k] != null ? DW3_WALL[it.k] : 1.5;
    if(it.k === "lp_down"){ const m = g.children[0], h = Math.max(0.5, ce); if(m && m.scale && m.position){ m.scale.z = h / 3; m.position.z = h / 2; } }
    g.position.set(X(x), Y(y), z); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180;
    root.add(g);
    return true;
  };
}
// Cables reach a rack on the raised floor at its top.
if(typeof _dw3RtEndZ === "function"){
  const _dw3pEndZ = _dw3RtEndZ;
  _dw3RtEndZ = function(it, ceilOf){
    const r = _dw3pEndZ(it, ceilOf);
    const d = typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null;
    if(r == null || !d || !_dw3pIsFloorItem(it)) return r;
    return r + dw3pLift(it, d);
  };
}

// ── The raised floor in 3D (called from 33) ─────────────────────────────────
const DW3P_PED_MAX = 1200;
function dw3pRaisedFloor(root, z, X, Y, mat, cut){
  if(typeof THREE === "undefined" || typeof _dw3MdKit !== "function" || typeof _dw3 === "undefined" || !_dw3) return false;
  const T = THREE, d = _dw3.d, fh = (Number(z.fh) || 600) / 1000, p = z.pts, K = _dw3MdKit(mat);
  const F = typeof dwMepFloor === "function" ? dwMepFloor(z, d) : null;
  // the deck, seen through, so the pedestals and what runs below show
  if(fh <= cut){
    const sh = new T.Shape(); sh.moveTo(X(p[0]), Y(p[1])); for(let i = 2; i < p.length; i += 2) sh.lineTo(X(p[i]), Y(p[i + 1])); sh.closePath();
    const g = new T.Mesh(new T.ExtrudeGeometry(sh, {depth:0.03, bevelEnabled:false}), mat("#C9D1D6", {transparent:true, opacity:0.5, depthWrite:false}));
    g.material.userData = {rl:{m:"lam"}}; g.position.z = fh - 0.03; g.renderOrder = 1; root.add(g);
  }
  if(!F || F.big) return true;
  // tile joints on the deck
  if(fh <= cut && typeof _dwmClip === "function" && T.LineSegments && T.BufferGeometry){
    const pos = [], zt = fh + 0.002;
    for(let x = F.ox + Math.ceil((F.b.x0 - F.ox) / F.ts) * F.ts; x < F.b.x1; x += F.ts) _dwmClip(p, true, x, F.b.y0, F.b.y1).forEach(s => pos.push(X(x), Y(s[0]), zt, X(x), Y(s[1]), zt));
    for(let y = F.oy + Math.ceil((F.b.y0 - F.oy) / F.ts) * F.ts; y < F.b.y1; y += F.ts) _dwmClip(p, false, y, F.b.x0, F.b.x1).forEach(s => pos.push(X(s[0]), Y(y), zt, X(s[1]), Y(y), zt));
    if(pos.length){
      const bg = new T.BufferGeometry(); bg.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
      root.add(new T.LineSegments(bg, new T.LineBasicMaterial({color:new T.Color("#6E7F8A")})));
    }
  }
  // pedestals where the BOQ counts them (v318: one list, walls included); every second one on a very large floor
  const nodes = F && Array.isArray(F.nodes) ? F.nodes : [];
  const step = Math.max(1, Math.ceil(nodes.length / DW3P_PED_MAX)), ph = Math.min(fh, cut) - 0.045;
  if(ph > 0.02) for(let n = 0; n < nodes.length; n += step){
    const x = X(nodes[n][0]), y = Y(nodes[n][1]);
    K.box(root, x, y, 0, 0.1, 0.1, 0.006, "#78909C");
    K.cyl(root, x, y, 0.006, 0.011, ph - 0.006, "#90A4AE");
    if(fh <= cut) K.box(root, x, y, fh - 0.045, 0.09, 0.09, 0.012, "#78909C");
  }
  return true;
}

// ── Levels: the 3D height of a run ──────────────────────────────────────────
if(typeof _dw3RtCabZ === "function"){
  const _dw3pCabZ = _dw3RtCabZ;
  _dw3RtCabZ = function(c, T, trays, items, idx, ceilOf){
    if(dw3pIsUf(c) && _dw3pTyped(c) == null && typeof _dw3 !== "undefined" && _dw3 && _dw3.d){
      const p = c.pts || [], tr = T && T.pipe ? [] : (c.tr || []).filter(id => trays && trays[id] && trays[id].lv === "uf");      // v375: in a run on the slab it lies at that run's height
      return tr.length ? _dw3pCabZ(Object.assign({}, c, {tr}), T, trays, items, idx, ceilOf) : dw3pUfZ(_dw3.d, p[0], p[1], !!(T && T.pipe));
    }
    return _dw3pCabZ(c, T, trays, items, idx, ceilOf);
  };
}
// The joints where a pipe changes level: [{E, at, dz}]
function dw3pDrops(c, d){
  if(typeof dwGpNet !== "function" || !dwGpIsPipe(c)) return [];
  const N = dwGpNet(d), E2 = N.ends[c.id] || [], out = [];
  E2.forEach(E => {
    if(E.kind !== "run" && E.kind !== "end") return;
    if(E.kind === "end" && !(N.idx[c.id] > N.idx[E.o.id])) return;   // one of the pair counts it
    const at = E.kind === "run" ? E.at : _dwGpEndPt(E.o, E.oe);
    const dz = Math.abs(dw3pLvZ(c, d, at[0], at[1]) - dw3pLvZ(E.o, d, at[0], at[1]));
    if(dz > 0.05) out.push({E, at, dz});
  });
  return out;
}
// v347: the riser from a cylinder up to its pipe (or down to one under the floor),
// after the 0.45 m hose: 3D draws it and its elbow was counted, its length was not.
// v377: the top of a cylinder on a raised floor is asked of this drawing: with the 3D view closed it would be another length
function _dw3pOf(d, f){ const S = _dw3; if(S && S.d === d) return f(); _dw3 = Object.assign({}, S, {d}); try{ return f(); } finally { _dw3 = S; } }
function dw3pRise(c, d){
  if(typeof dwGpNet !== "function" || !dwGpIsPipe(c)) return 0;
  return (dwGpNet(d).ends[c.id] || []).reduce((a, E) => {
    if(E.kind !== "item" || E.it.k === "sup_noz") return a;
    const ez = _dw3pOf(d, () => _dw3RtEndZ(E.it, () => 3)); if(ez == null) return a;
    const dz = dw3pLvZ(c, d, Number(E.it.x) || 0, Number(E.it.y) || 0) - ez;
    return a + (dz > 0 ? Math.max(0, dz - 0.45) : -dz);
  }, 0);
}
// The drop's vertical length goes into the pipe's length (unless a vertical
// length is typed in, which then wins).
if(typeof dwCableLen === "function"){
  const _dw3pLen = dwCableLen;
  dwCableLen = function(c, d){
    const L = _dw3pLen(c, d);
    if(!d || !c || !(DW_CABLES[c.t] || {}).pipe || Number(c.vert) > 0 || (c.pts || []).length < 4) return L;
    const dr = dw3pDrops(c, d).reduce((a, x) => a + x.dz, 0);
    if(dr > 0){ L.drop = Math.round(dr * 100) / 100; L.vert += L.drop; L.total = (L.plan + L.vert) * (1 + L.slack / 100); }
    const up = L.byHand ? 0 : dw3pRise(c, d);
    if(up > 0.05){ L.riser = Math.round(up * 100) / 100; L.vert += L.riser; L.total = (L.plan + L.vert) * (1 + L.slack / 100); }
    return L;
  };
}
// An elbow at the foot of each drop.
if(typeof dwGpFit === "function"){
  const _dw3pFit = dwGpFit;
  dwGpFit = function(c, d, put){
    _dw3pFit(c, d, put);
    const n = dw3pDrops(c, d).length;
    if(n) put(`gp90|${dwGpDn(c)}${typeof _dwGpG === "function" ? _dwGpG(c) : ""}`, n);
  };
}
// Plan: dashed under the floor, a riser mark where it changes level.
if(typeof dwCablePrims === "function"){
  const _dw3pPrims = dwCablePrims;
  dwCablePrims = function(c, d, opt){
    const out = _dw3pPrims(c, d, opt);
    if(!out.length || !c) return out;
    if(dw3pIsUf(c) && out[0] && out[0].t === "p") out[0].dash = [2, 1.2];
    if(d && (DW_CABLES[c.t] || {}).pipe){
      const R = dwSymR(d), col = (opt && opt.color) || DW_CABLES[c.t].c;
      dw3pDrops(c, d).forEach(x => {
        const r = R * 0.3, cx = x.at[0], cy = x.at[1];
        out.push({t:"c", x:cx, y:cy, r, st:col, lw:0.35});
        out.push({t:"p", pts:[cx - r * 0.7, cy - r * 0.7, cx + r * 0.7, cy + r * 0.7], z:false, st:col, lw:0.35});
      });
    }
    return out;
  };
}
// 3D: the riser between the two levels.
if(typeof dw3GpFit === "function"){
  const _dw3pGpFit = dw3GpFit;
  dw3GpFit = function(root, X, Y, mat, ceilOf){
    _dw3pGpFit(root, X, Y, mat, ceilOf);
    if(typeof _dw3MdKit !== "function" || !_dw3 || !_dw3.d) return;
    const d = _dw3.d, N = dwGpNet(d), K = _dw3MdKit(mat), cut = typeof dw3CutH === "function" ? dw3CutH() : Infinity;
    N.pipes.forEach(c => (N.ends[c.id] || []).forEach(E => {
      if(E.kind !== "run" && E.kind !== "end") return;
      if(E.kind === "end" && !(N.idx[c.id] > N.idx[E.o.id])) return;
      const z1 = _dw3GpZ(c, d, ceilOf), z2 = _dw3GpZ(E.o, d, ceilOf), lo = Math.min(z1, z2), hi = Math.min(Math.max(z1, z2), cut);
      if(!(hi - lo > 0.05)) return;
      const at = E.kind === "run" ? E.at : _dwGpEndPt(E.o, E.oe), x = X(at[0]), y = Y(at[1]), r = _dw3GpR(c), red = DW_CABLES[c.t].c;
      K.rod(root, [x, y, lo], [0, 0, 1], hi - lo, r, red);
      K.sph(root, x, y, lo, r * 1.3, red);
    }));
  };
}
// Nozzles on a pipe under the floor face up unless set otherwise.
if(typeof dwGpNozOpts === "function"){
  const _dw3pNoz = dwGpNozOpts;
  dwGpNozOpts = function(it){
    const O = _dw3pNoz(it);
    if(it && it.p && it.p.or) return O;
    if(!it || typeof dwGpNet !== "function") return O;
    // the drawing that holds this nozzle: the one last worked out, the one in 3D, the one open
    const M = typeof _dwGpMemo !== "undefined" ? _dwGpMemo : null;
    const ds = [M && M.d, typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null, typeof _dwE !== "undefined" && _dwE ? _dwE.d : null];
    for(const d of ds){
      if(!d || !(d.items || []).includes(it)) continue;
      const N = dwGpNet(d), Z = N && N.noz ? N.noz[it.id] : null;
      if(Z && Z.it === it && dw3pIsUf(Z.c)) O.or = "up";
      break;
    }
    return O;
  };
}
if(typeof dwGpNozHTML === "function"){
  const _dw3pNozHTML = dwGpNozHTML;
  dwGpNozHTML = function(it){ if(_dwE && _dwE.d) dwGpNet(_dwE.d); return _dw3pNozHTML(it); };
}
if(typeof dwGsItemBoq === "function"){
  const _dw3pItemBoq = dwGsItemBoq;
  dwGsItemBoq = function(it, d, add){ if(it && it.k === "sup_noz" && d && typeof dwGpNet === "function") dwGpNet(d); return _dw3pItemBoq(it, d, add); };
}
if(typeof dwGsOnSet === "function"){
  const _dw3pOnSet = dwGsOnSet;
  dwGsOnSet = function(f, obj, val){
    _dw3pOnSet(f, obj, val);
    // "Pendent" on a pipe under the floor is a choice, not the default: keep it
    if(f === "p.or" && val === "pd" && obj && obj.k === "sup_noz" && _dwE && _dwE.d){
      const Z = dwGpNet(_dwE.d).noz[obj.id];
      if(Z && dw3pIsUf(Z.c)){ obj.p = obj.p || {}; obj.p.or = "pd"; }
    }
  };
}

// ── Editor: level of a run, tools under the floor, raised floor in a gas room
if(typeof dwRtCableHTML === "function"){
  const _dw3pCabHTML = dwRtCableHTML;
  dwRtCableHTML = function(c){
    const h = _dw3pCabHTML(c), E = _dwE; if(!E || !c) return h;
    const pipe = !!(DW_CABLES[c.t] || {}).pipe, L = dwCableLen(c, E.d);
    const note = dw3pIsUf(c) ? (pipe ? "Runs in the floor void, dashed on the plan. Nozzles on it face up unless set otherwise." : "Runs in the floor void, dashed on the plan.")
      : "Under the ceiling or in its tray, as drawn.";
    const hd = typeof dwHdLvHTML === "function" && dwUpm(E.d) ? dwHdLvNote(c, E.d) : null;      // v376: the slab, the walls and the false ceiling (138)
    return `<div class="dw-sec"><div class="dw-sh">Level</div>${hd ? dwHdLvHTML(c) : `<div class="dw-grid2">
      ${_dwFld("Runs", _dwSel("lv", c.lv || "", [["", "At the ceiling"], ["uf", "Under the raised floor"]], true))}</div>`}
      <div class="dw-note">${_dwEsc(hd && hd.length ? hd.concat(dw3pIsUf(c) ? [note] : []).join(" ") : note)}${L.drop ? ` Drop between levels: ${_dwEsc(typeof dwFmtLen === "function" ? dwFmtLen(L.drop) : String(L.drop))} m, added to the length, with an elbow at its foot.` : ""}${L.riser ? ` Riser at the cylinder: ${_dwEsc(typeof dwFmtLen === "function" ? dwFmtLen(L.riser) : String(L.riser))} m, added to the length.` : ""}</div></div>` + h;
  };
}
// A tool picked any other way draws at the ceiling.
if(typeof window.dwSetMode === "function"){
  const _dw3pSetMode = window.dwSetMode;
  window.dwSetMode = function(m){ if(_dwE && !_dwE._lvHold) _dwE.rtLv = ""; return _dw3pSetMode.apply(this, arguments); };
}
window.dw3pTool = function(kind, sys){
  const E = _dwE; if(!E || !E.canEdit || typeof window.dwRtTool !== "function") return;
  E._lvHold = true;
  try{ window.dwRtTool(kind, sys); } finally { E._lvHold = false; }
  E.rtLv = "uf";
  if(typeof toast === "function") toast(kind === "pipe" ? "Draw the drop from the ceiling main into the floor void" : "Drawing under the raised floor");
};
if(typeof dwCbOnNew === "function"){
  const _dw3pOnNew = dwCbOnNew;
  dwCbOnNew = function(c, d){
    const r = _dw3pOnNew(c, d);
    if(_dwE && _dwE.rtLv === "uf" && c) c.lv = "uf";
    return r;
  };
}
function dw3pRfFor(z, d){
  const p = z.pts || []; if(p.length < 6) return null;
  let cx = 0, cy = 0; for(let i = 0; i < p.length; i += 2){ cx += p[i]; cy += p[i + 1]; } cx /= p.length / 2; cy /= p.length / 2;
  return dw3pRfAt(d, cx, cy);
}
if(typeof dwGsZoneHTML === "function"){
  const _dw3pGsZone = dwGsZoneHTML;
  dwGsZoneHTML = function(z){
    const h = _dw3pGsZone(z), E = _dwE;
    if(!E || !z || z.t !== "gas") return h;
    const rf = dw3pRfFor(z, E.d);
    const body = rf ? `<div class="dw-note">✓ Raised floor drawn, ${_dwEsc(String(rf.fh || 600))} mm high, ${_dwEsc(String(rf.ts || 600))} mm tiles. Racks and cooling stand on it in 3D.</div>`
      : `<div class="dw-note">No raised floor is drawn in this room. Add one to see the tiles, pedestals and floor void in 3D and to run pipes and cables under it.</div>
         ${E.canEdit ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dw3pAddRf(${jsArg(z.id)})">▦ Add raised floor</button></div>` : ""}`;
    return h + `<div class="dw-sec"><div class="dw-sh">Raised floor</div>${body}</div>`;
  };
}
window.dw3pAddRf = function(zid){
  const E = _dwE; if(!E || !E.canEdit) return;
  const z = (E.d.zones || []).find(x => x.id === zid && x.t === "gas"); if(!z || (z.pts || []).length < 6) return;
  if(dw3pRfFor(z, E.d)) return toast("This room already has a raised floor");
  dwEdBegin();
  const fh = Number(z.rf) > 0 ? Math.round(Number(z.rf) * 1000) : 600;
  const nz = {id:dwId("z"), t:"rf", pts:z.pts.slice(), ts:600, fh, lb:""}; if(typeof dwAfNew === "function") dwAfNew(nz);
  E.d.zones.push(nz);
  E.sel = {t:"zone", id:nz.id};
  dwEdChanged(); dwEdPanel();
  if(typeof saveToast === "function") saveToast("Raised floor added ✓");
};

// ── v319: a door set fitted to its door ─────────────────────────────────────
// The 3D view puts each part of a door set where an installer would fit it on
// the real door: the entry reader on the outside face beside the lock side of
// the frame, the exit reader or exit button inside, the break glass beside it,
// the maglock and the door contact at the head of the frame. Heights are to
// the centre of each device. Outside is the side the leaf does not swing to.
const DW_DOOR_FIT = {rdr:1.1, rex:1.1, bg:1.2, jamb:0.15, step:0.15};
const _DW3P_DH = {acs_reader:0.12, acs_bio:0.17, acs_rex:0.086, acs_bg:0.086, acs_lock:0.03, acs_dc:0.08};
const _DW3P_DD = {acs_reader:0.02, acs_bio:0.04, acs_rex:0.02, acs_bg:0.03, acs_lock:0.04, acs_dc:0.012};
// The door a set belongs to: the one it is linked to, else the nearest free
// door within 1 m of it.
function dwDoorSetHost(it, d){
  if(!it || !d || typeof dwArchModel !== "function" || !dwUpm(d) || !(d.opens || []).length) return null;
  const m = dwArchModel(d), u = dwUpm(d), p = it.p || {};
  if(p.host){ const oi = m.O.get(p.host); if(oi && oi.o.k !== "win") return oi; }
  let best = null, bd = 1.0 * u;
  for(const oi of m.O.values()){
    if(oi.o.k === "win" || (oi.o.acs && oi.o.acs !== it.id)) continue;
    const c = _dwaPt(oi.r, (oi.s0 + oi.s1) / 2, (oi.r.L - oi.r.R) / 2), dd = Math.hypot(c[0] - it.x, c[1] - it.y);
    if(dd <= bd){ bd = dd; best = oi; }
  }
  return best;
}
// v361: what stands round a door in the plan, near enough to take the place of a reader: walls, glass and columns, as outlines
function _dwDsAround(d, c, R){
  const m = dwArchModel(d), u = dwUpm(d) || 1, L = [], put = p => { let a = Infinity, b = Infinity, e = -Infinity, f = -Infinity; for(let i = 0; i + 1 < p.length; i += 2){ a = Math.min(a, p[i]); e = Math.max(e, p[i]); b = Math.min(b, p[i + 1]); f = Math.max(f, p[i + 1]); } if(p.length >= 6 && a < c[0] + R && e > c[0] - R && b < c[1] + R && f > c[1] - R) L.push(p); };
  m.pieces.forEach(p => put(p.poly)); m.O.forEach(o => { if(o.o.k === "win") o.slice.forEach(put); });
  (d.cols || []).forEach(q => { const w = (Number(q.w) || 0.4) / 2 * u, h = (Number(q.dp) || Number(q.w) || 0.4) / 2 * u, a = (Number(q.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), x = Number(q.x), y = Number(q.y); if(isFinite(x) && isFinite(y)) put([[-w, -h], [w, -h], [w, h], [-w, h]].reduce((o, k) => o.concat(x + k[0] * ca - k[1] * sa, y + k[0] * sa + k[1] * ca), [])); }); return L;
}
// The first surface on the way from a towards b: {t: how far, 0 to 1, n: the way it faces}, or null when the way is free
function _dwDsRay(L, a, b){
  const dx = b[0] - a[0], dy = b[1] - a[1]; let best = null; L.forEach(p => { for(let i = 0, j = p.length - 2; i < p.length; j = i, i += 2){ const ex = p[i] - p[j], ey = p[i + 1] - p[j + 1], k = dx * ey - dy * ex; if(Math.abs(k) < 1e-12) continue; const qx = p[j] - a[0], qy = p[j + 1] - a[1], t = (qx * ey - qy * ex) / k, s = (qx * dy - qy * dx) / k; if(t < 0 || t > 1 || s < -1e-6 || s > 1 + 1e-6 || (best && t >= best.t)) continue; const l = Math.hypot(ex, ey); let n = [ey / l, -ex / l]; if(n[0] * dx + n[1] * dy > 0) n = [-n[0], -n[1]]; best = {t, n}; } }); return best;
}
// Places for the devices of one side of a door, best first, each where a hand reaches and nothing hides it: on the wall by the lock,
// on the face of a column that stands there, on the wall or column that goes off at a right angle, then the same by the hinges.
function dwDoorSpots(d, q){      // q: {r, s0, s1, jt, away, v: the face, n: which way along r.nrm, u}
  const {r, s0, s1, jt, away, v, n, u} = q, sm = (s0 + s1) / 2, at = (t, k) => _dwaPt(r, t, v + n * k * u), L = _dwDsAround(d, at(sm, 0.5), 3 * u + (s1 - s0)), F = DW_DOOR_FIT, out = [], hw = 0.055 * u, far = 0.7, nx = r.nrm[0] * n, ny = r.nrm[1] * n;
  const flat = (a, b, e, w) => { const A = _dwDsRay(L, a, b); if(!A || Math.abs(A.n[0] * w[0] + A.n[1] * w[1]) < 0.98) return null; for(const k of [-1, 1]){ const o = [e[0] * hw * k, e[1] * hw * k], B = _dwDsRay(L, [a[0] + o[0], a[1] + o[1]], [b[0] + o[0], b[1] + o[1]]); if(!B || Math.abs(B.t - A.t) * Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.012 * u) return null; } return {x:a[0] + (b[0] - a[0]) * A.t, y:a[1] + (b[1] - a[1]) * A.t, nx:A.n[0], ny:A.n[1]}; };
  const wall = (j, w) => { const o = []; for(let i = 0; i < 6; i++){ const t = j + w * (F.jamb + F.step * i) * u; if(_dwDsRay(L, at(sm, far), at(t, far))) break; const p = flat(at(t, far), at(t, -0.05), r.dir, [nx, ny]); if(p) o.push(p); } return o; };
  const side = (j, w) => { const o = []; for(let i = 0; i < 8; i++){ const k = 0.14 + F.step * i, p = flat(at(sm, k), at(j + w * 1.1 * u, k), [nx, ny], [r.dir[0], r.dir[1]]), e = at(j, k); if(p && ((p.x - e[0]) * r.dir[0] + (p.y - e[1]) * r.dir[1]) * w > 0.09 * u) o.push(p); } return o; };      // not where the open leaf would strike it
  const other = jt === s1 ? s0 : s1; [wall(jt, away), side(jt, away), wall(other, -away), side(other, -away)].forEach(L => out.push(...L)); return out;
}
// Every part of a set in world terms: {k, x, y (drawing units), z (m, the
// model's top), rot (radians, the way its face looks)}.
function dwDoorSetFit(it, d){
  const u = dwUpm(d); if(!u || !it) return null;
  const o = dwDoorOpts(it), oi = dwDoorSetHost(it, d);
  let r, s0, s1, sw, hg, st, ht;
  if(oi){ r = oi.r; s0 = oi.s0; s1 = oi.s1; sw = Number(oi.o.sw) === -1 ? -1 : 1; hg = oi.o.hg; st = oi.o.st || "single"; ht = Number(oi.o.ht) > 0 ? Number(oi.o.ht) : 2.1; }
  else {
    // no door drawn: a 0.9 m door in a 0.2 m wall, centred on the set
    const a = (Number(it.a) || 0) * Math.PI / 180, out = [Math.cos(a), Math.sin(a)], nrm = [-out[0], -out[1]], dir = [nrm[1], -nrm[0]];
    const W = 0.9 * u, h = 0.1 * u;
    r = {w:{a:[it.x - dir[0] * W / 2, it.y - dir[1] * W / 2]}, dir, nrm, L:h, R:h};
    s0 = 0; s1 = W; sw = 1; hg = ""; st = "single"; ht = 2.1;
  }
  // the lock side: opposite the hinges of a single leaf
  const latchHi = st === "single" ? hg !== "b" : true, jt = latchHi ? s1 : s0, away = latchHi ? 1 : -1;
  const vOut = sw > 0 ? -r.R : r.L, vIn = sw > 0 ? r.L : -r.R, nOut = sw > 0 ? -1 : 1;   // along r.nrm
  const ang = k => Math.atan2(r.nrm[1] * k, r.nrm[0] * k);
  const rdr = o.bio ? "acs_bio" : "acs_reader", parts = [];
  const put = (k, t, side, zc) => {
    const n = side === "out" ? nOut : -nOut, v = (side === "out" ? vOut : vIn) + n * (_DW3P_DD[k] || 0.02) / 2 * u, P = _dwaPt(r, t, v);
    parts.push({k, x:P[0], y:P[1], z:zc + (_DW3P_DH[k] || 0.1) / 2, rot:ang(n), side});
  };
  const along = m => jt + away * m * u;
  // v361: a column or a side wall by the door hid the devices behind it: each goes to the first free place that is seen
  const spots = side => { if(!oi) return []; const n = side === "out" ? nOut : -nOut; try{ return dwDoorSpots(d, {r, s0, s1, jt, away, v:side === "out" ? vOut : vIn, n, u}); }catch(e){ console.warn("door set", e); return []; } };
  const fitIn = (list, side) => {      // list: [[kind, height], …]
    const P = list.length ? spots(side) : []; list.forEach(([k, z], i) => {
      if(!P.length) return put(k, along(DW_DOOR_FIT.jamb + DW_DOOR_FIT.step * i), side, z);
      const p = P[i % P.length], up = Math.floor(i / P.length) * 0.17, e = (_DW3P_DD[k] || 0.02) / 2 * u; parts.push({k, x:p.x + p.nx * e, y:p.y + p.ny * e, z:(up ? DW_DOOR_FIT.bg + 0.05 + up : z) + (_DW3P_DH[k] || 0.1) / 2, rot:Math.atan2(p.ny, p.nx), side}); });
  };
  fitIn(o.rOut ? [[rdr, DW_DOOR_FIT.rdr]] : [], "out");
  fitIn([o.rIn && [rdr, DW_DOOR_FIT.rdr], o.rex && ["acs_rex", DW_DOOR_FIT.rex], o.bg && ["acs_bg", DW_DOOR_FIT.bg]].filter(Boolean), "in");
  // the maglock on the inside face at the head, its armature on the leaf's lock side
  if(o.lock){
    const k = "acs_lock", n = -nOut, v = vIn + n * (_DW3P_DD[k] / 2) * u, P = _dwaPt(r, jt - away * 0.15 * u, v);
    parts.push({k, x:P[0], y:P[1], z:ht - 0.02, rot:ang(n), side:"in", along:Math.atan2(r.dir[1], r.dir[0])});
  }
  // the door contact in the head of the frame, near the lock side
  if(o.dc){
    const k = "acs_dc", P = _dwaPt(r, jt - away * 0.08 * u, (vIn + vOut) / 2 + (vIn - vOut) * 0.3);
    parts.push({k, x:P[0], y:P[1], z:ht, rot:ang(-nOut), side:"head"});
  }
  return {parts, host:oi ? oi.o.id : "", ht, box:[[s0, r.L], [s1, r.L], [s1, -r.R], [s0, -r.R]].map(q => _dwaPt(r, q[0], q[1])), sw};
}
// A door set placed by hand near a door joins it (within 1 m).
function dwDoorSetLinkNear(it, d){
  if(!it || !d || it.p && it.p.host) return null;
  const oi = dwDoorSetHost(it, d);
  if(!oi || oi.o.acs) return null;
  it.p = it.p || {}; it.p.host = oi.o.id; oi.o.acs = it.id;
  if(typeof dwArchSync === "function") dwArchSync(d);
  return oi.o;
}
window.dwDoorSetToNearest = function(){
  const E = _dwE; if(!E || !E.canEdit || !E.sel || E.sel.t !== "item") return;
  const it = E.d.items.find(x => x.id === E.sel.id); if(!it) return;
  const oi = dwDoorSetHost(it, E.d);
  if(!oi || oi.o.acs){ toast("No free door within 1 m — move the set next to a door first"); return; }
  dwEdBegin();
  const o = dwDoorSetLinkNear(it, E.d);
  dwEdChanged(); dwEdPanel();
  if(o) saveToast(`On ${o.tag || "the door"} ✓`);
};
// In a door set's panel: where it sits.
function dw3pDoorSetHTML(it){
  const E = _dwE, K = it && dwKind(it.k);
  if(!E || !K || !K.door || !dwUpm(E.d)) return "";
  const p = it.p || {}, host = p.host && (E.d.opens || []).find(o => o.id === p.host);
  if(host) return `<div class="dw-sec"><div class="dw-sh">Door</div><div class="dw-note">Fitted on <b>${_dwEsc(host.tag || "the door")}</b>: entry reader outside on the lock side at 1.1 m, exit devices inside, maglock and contact at the head. It follows the door if the door moves.</div></div>`;
  const near = dwDoorSetHost(it, E.d);
  return `<div class="dw-sec"><div class="dw-sh">Door</div><div class="dw-note">${near && !near.o.acs ? `Shown on ${_dwEsc(near.o.tag || "the nearest door")} in 3D.` : "No door drawn here: 3D shows a 0.9 m door around the set."}</div>
    ${E.canEdit && near && !near.o.acs ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwDoorSetToNearest()">Put on ${_dwEsc(near.o.tag || "the nearest door")}</button></div>` : ""}</div>`;
}

// ── v319: wall colours ──────────────────────────────────────────────────────
// A colour for each wall, or one for every wall of a type in this drawing.
// Seen in 3D and in the 3D export; the 2D plan keeps the standard hatch.
const DW_WALL_COL = {
  "9010":["RAL 9010 pure white", "#F1ECE1"],
  "9016":["RAL 9016 traffic white", "#F1F0EA"],
  "7035":["RAL 7035 light grey", "#CBD0CC"],
  "1015":["RAL 1015 light ivory (beige)", "#E6D2B5"],
  "1013":["RAL 1013 oyster white", "#E3D9C6"],
  "conc":["Fair-faced concrete grey", "#A8A9A4"],
  "brick":["Red brick", "#A9573F"],
  "block":["Block, unpainted", "#BDB8AE"],
  "7016":["RAL 7016 anthracite grey", "#383E42"]};
function _dwWallColHex(v){
  if(DW_WALL_COL[v]) return DW_WALL_COL[v][1];
  return _dw3pHex(v);
}
// The colour a wall shows in 3D: its own, else its type's in this drawing,
// else the standard one.
function dwWallCol(w, d){
  const ty = w && (w.ty || "int"), base = (DW_WALL[ty] || DW_WALL.int).c3 || "#F4F1EB";
  if(!w || ty === "glass" || ty === "sep") return base;
  return _dwWallColHex(w.col) || _dwWallColHex(d && d.wcol && d.wcol[ty]) || base;
}
function _dwWallColName(v){ return DW_WALL_COL[v] ? DW_WALL_COL[v][0] : _dw3pHex(v) ? "colour " + _dw3pHex(v).toUpperCase() : ""; }
function dwWallColHTML(w){
  const E = _dwE; if(!E || !w) return "";
  const d = E.d, ty = w.ty || "int", ed = E.canEdit, own = w.col ? (DW_WALL_COL[w.col] ? w.col : "custom") : "";
  const tdef = d.wcol && d.wcol[ty], tlb = (DW_WALL[ty] || DW_WALL.int).lb.toLowerCase();
  const stdName = tdef ? _dwWallColName(tdef) + ` (all ${tlb}s)` : "standard";
  const opts = [["", `As the others (${stdName})`]].concat(Object.keys(DW_WALL_COL).map(k => [k, DW_WALL_COL[k][0]]), [["custom", "Other colour…"]]);
  const sel = `<select aria-label="Wall colour" ${ed ? `onchange="dwWallColSet(this.value)"` : "disabled"}>${opts.map(x => `<option value="${x[0]}" ${x[0] === own ? "selected" : ""}>${_dwEsc(x[1])}</option>`).join("")}</select>`;
  const pick = own === "custom" ? `<input type="color" aria-label="Wall colour" value="${_dwEsc(_dw3pHex(w.col) || "#E6D2B5")}" ${ed ? `onchange="dwWallColSet(this.value)"` : "disabled"}>` : "";
  const sw = `<span style="display:inline-block;width:14px;height:14px;border-radius:3px;border:1px solid #9AA1A8;vertical-align:-2px;background:${dwWallCol(w, d)}"></span>`;
  return `<div class="dw-sec"><div class="dw-sh">Colour ${sw}</div><div class="dw-grid2">${_dwFld("This wall", sel)}${pick ? _dwFld("Pick", pick) : ""}</div>
    ${ed ? `<div class="dw-acts"><button type="button" class="btn btn-sm btn-secondary" onclick="dwWallColAll()">Use for all ${_dwEsc(tlb)}s</button>${tdef ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwWallColAll(1)">Standard for all ${_dwEsc(tlb)}s</button>` : ""}</div>` : ""}
    <div class="dw-note">Seen in 3D and the 3D export. The plan keeps the standard wall hatch.</div></div>`;
}
window.dwWallColSet = function(v){
  const E = _dwE, w = typeof _dwSelObj === "function" ? _dwSelObj() : null;
  if(!E || !E.canEdit || !w || !E.sel || E.sel.t !== "wall") return;
  const s = String(v || "");
  if(s !== "" && s !== "custom" && !DW_WALL_COL[s] && !_dw3pHex(s)) return;
  dwEdBegin();
  if(s === "") delete w.col;
  else if(s === "custom") w.col = _dwWallColHex(w.col) || "#E6D2B5";      // the picker starts on the colour it had
  else w.col = s;
  dwEdChanged(); dwEdPanel();
};
// The selected wall's colour for every wall of its type (or back to standard).
window.dwWallColAll = function(clear){
  const E = _dwE, w = typeof _dwSelObj === "function" ? _dwSelObj() : null;
  if(!E || !E.canEdit || !w || !E.sel || E.sel.t !== "wall") return;
  const d = E.d, ty = w.ty || "int";
  if(ty === "glass" || ty === "sep") return;
  dwEdBegin();
  d.wcol = d.wcol || {};
  if(clear){ delete d.wcol[ty]; }
  else { const c = w.col || (d.wcol[ty]) || ""; if(c) d.wcol[ty] = c; else delete d.wcol[ty]; }
  (d.walls || []).forEach(x => { if((x.ty || "int") === ty) delete x.col; });
  if(!Object.keys(d.wcol).length) delete d.wcol;
  dwEdChanged(); dwEdPanel();
  if(typeof saveToast === "function") saveToast(clear ? "Standard colour for all of them ✓" : "Same colour for all of them ✓");
};

// The last function of this file: APP_PARTS waits for it.

// ── v320: doors open or closed in 3D ────────────────────────────────────────
// o.op: this door's angle (0 closed … 90 fully open); d.dop: the drawing's
// angle for every door that has none of its own. Neither set = 90°, as before.
// Someone who may not edit the drawing can still turn the doors in the 3D
// view (S.opt.dop); that stays in the view and is not saved.
function _dwDoorAngN(v){ if(v === "" || v == null) return null; const n = Number(v); return isFinite(n) ? Math.max(0, Math.min(90, Math.round(n))) : null; }
function dwDoorAngAll(d){
  const S = typeof _dw3 !== "undefined" ? _dw3 : null;
  if(S && S.d === d && S.opt && _dwDoorAngN(S.opt.dop) != null) return _dwDoorAngN(S.opt.dop);
  const v = _dwDoorAngN(d && d.dop); return v != null ? v : 90;
}
function dwDoorOpenAng(o, d){ const v = _dwDoorAngN(o && o.op); return v != null ? v : dwDoorAngAll(d); }
function _dw3pHasLeaves(d){ return (d.opens || []).some(o => o.k !== "win" && (o.st || "single") !== "open" && o.st !== "slide"); }
function dw3pDoorBarHTML(S){
  if(!S || !S.d || !_dw3pHasLeaves(S.d)) return "";
  const a = dwDoorAngAll(S.d);
  return `<button type="button" class="${a > 0 ? "on" : ""}" onclick="dw3dDoorToggle()" aria-label="Open or close the doors">🚪 ${a > 0 ? "Doors open " + a + "°" : "Doors closed"}</button><input type="range" class="dw3-cut" min="0" max="90" step="5" value="${a}" aria-label="Door opening angle" onchange="dw3dDoorAng(this.value)">`;
}
window.dw3dDoorAng = function(v){
  const S = typeof _dw3 !== "undefined" ? _dw3 : null; if(!S || !S.d) return;
  const n = _dwDoorAngN(v); if(n == null) return;
  const E = S.E;
  if(E && E.canEdit && E.d === S.d){
    dwEdBegin();
    if(n === 90) delete S.d.dop; else S.d.dop = n;
    if(S.opt) delete S.opt.dop;
    dwEdChanged();
  } else S.opt.dop = n;
  if(n > 0) S.lastDop = n;
  _dw3Bar(); _dw3Build(); _dw3Need();
};
window.dw3dDoorToggle = function(){
  const S = typeof _dw3 !== "undefined" ? _dw3 : null; if(!S || !S.d) return;
  const a = dwDoorAngAll(S.d);
  if(a > 0){ S.lastDop = a; window.dw3dDoorAng(0); }
  else window.dw3dDoorAng(S.lastDop > 0 ? S.lastDop : 90);
};
const DW_DOOR_OP = [["", "As the drawing"], ["0", "Closed"], ["15", "15°"], ["30", "30°"], ["45", "45°"], ["60", "60°"], ["75", "75°"], ["90", "Fully open (90°)"]];
function dw3pDoorOpHTML(o){
  const E = _dwE; if(!E || !o || o.k === "win" || (o.st || "single") === "open" || o.st === "slide") return "";
  const own = _dwDoorAngN(o.op), ed = E.canEdit, all = dwDoorAngAll(E.d);
  const opts = DW_DOOR_OP.slice(); if(own != null && !opts.some(x => x[0] === String(own))) opts.push([String(own), own + "°"]);
  const sel = `<select aria-label="Door open in 3D" ${ed ? `onchange="dw3pDoorOp(this.value)"` : "disabled"}>${opts.map(x => `<option value="${x[0]}" ${x[0] === (own == null ? "" : String(own)) ? "selected" : ""}>${_dwEsc(x[0] === "" ? x[1] + " (" + (all > 0 ? all + "°" : "closed") + ")" : x[1])}</option>`).join("")}</select>`;
  return `<div class="dw-sec"><div class="dw-sh">Open in 3D</div>${_dwFld("Leaf", sel)}<div class="dw-note">How far the leaf stands open in the 3D view and its pictures and PDF sheets. The plan always shows the full swing.</div></div>`;
}
window.dw3pDoorOp = function(v){
  const E = _dwE, o = typeof _dwSelObj === "function" ? _dwSelObj() : null;
  if(!E || !E.canEdit || !o || !E.sel || E.sel.t !== "open" || o.k === "win") return;
  const n = _dwDoorAngN(v);
  if(v !== "" && n == null) return;
  dwEdBegin();
  if(n == null) delete o.op; else o.op = n;
  dwEdChanged(); dwEdPanel();
};

function _dw3pReady(){ return true; }
Object.assign(window, {dw3pDoorCol:window.dw3pDoorCol, dw3pTool:window.dw3pTool, dw3pAddRf:window.dw3pAddRf, dwWallColSet:window.dwWallColSet, dwWallColAll:window.dwWallColAll, dwDoorSetToNearest:window.dwDoorSetToNearest, dw3dDoorAng:window.dw3dDoorAng, dw3dDoorToggle:window.dw3dDoorToggle, dw3pDoorOp:window.dw3pDoorOp});
