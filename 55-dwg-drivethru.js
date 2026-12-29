// ════════════════════════════════════════════════════════════════════════════
//  55 · DRIVE-THRU (v327)
//  A new system, "Drive-thru", for the drawings:
//    • The lane: one item is a straight run of lane at its true size — its
//      length, its width, the kerbs, the painted edge lines and arrows, and
//      the car positions (one car every 6 m by default). Put lanes end to
//      end for a bend.
//    • The order point and the screens: digital menu boards (one, two or
//      three 55-inch screens on a pedestal), the pre-sell board, the speaker
//      post (alone, with the order confirmation screen on top, or under a
//      canopy) and the stand-alone order confirmation display.
//    • Car detection: the vehicle loop sawn into the lane (60 × 18 inch, six
//      turns, is the usual one at the order point and the window), with its
//      lead-in, saw cut and sealant in the BOQ, and the loop detector.
//    • Inside: the headset base station (audio and the loop inputs), the
//      wireless headsets and their charger, the command console (PAR Clear's
//      11.6-inch touchscreen is the example), the speed-of-service timer
//      display, the kitchen display, the POS terminal and the service window
//      with its air curtain.
//    • Outside: the height clearance bar and bollards.
//    • 3D: real models drawn in code. BOQ, an Excel sheet "Drive-thru" that
//      checks where the loops sit, and a drive-thru tab in the calculators.
//  Makers' names are labels only, never their artwork. Sizes are typical of
//  the makers' data sheets; the site, the maker's installation guide and the
//  engineer decide.
//  Hooks: dwMdSize / dwMdPrims / dwMdHTML / dwMdBoqNote (34), dw3MdItem
//  (34, 51), dwCbItemBoq (45), dwArchSheets (30), the calculators (52).
// ════════════════════════════════════════════════════════════════════════════

Object.assign(DW_SYS, {
  dt:{lb:"Drive-thru", c:"#3949AB", aci:172, layer:"ELV-DRIVETHRU", asset:"Drive-Thru", match:["drive-thru", "drive thru", "drivethru", "drive-through", "drive through"]}
});
DW_SYS_ORDER.push("dt");

// ── Symbols ────────────────────────────────────────────────────────────────
Object.assign(DW_KINDS, {
  dt_lane:{sys:"dt", lb:"Drive-thru lane (straight run)", pre:"LANE", na:1,
    g:[_dwR(-1.1, -0.55, 1.1, 0.55, 3), ["l", -0.7, 0, 0.45, 0], ["p", [0.45, -0.22, 0.85, 0, 0.45, 0.22], 1, 2]]},
  dt_menu:{sys:"dt", lb:"Digital menu board (outdoor, on a pedestal)", pre:"MB",
    g:[_dwR(-1.05, -0.45, 1.05, 0.45, 1), _dwR(-0.95, -0.35, -0.35, 0.35, 2), _dwR(-0.3, -0.35, 0.3, 0.35, 2), _dwR(0.35, -0.35, 0.95, 0.35, 2)]},
  dt_pre:{sys:"dt", lb:"Pre-sell / preview board", pre:"PB",
    g:[_dwR(-0.6, -0.45, 0.6, 0.45, 1), _dwR(-0.45, -0.32, 0.45, 0.32, 2), ["t", "P", 0, 0, 0.4, "w"]]},
  dt_spk:{sys:"dt", lb:"Speaker post / order point", pre:"SP",
    g:[["c", 0, 0, 0.7, 1], ["c", 0, 0, 0.32, 2], ["l", 0.7, 0, 1.0, 0], ["a", 0.55, 0, 0.55, -40, 40]]},
  dt_ocd:{sys:"dt", lb:"Order confirmation display (stand-alone)", pre:"OCD",
    g:[_dwR(-0.6, -0.75, 0.6, 0.75, 1), _dwR(-0.45, -0.6, 0.45, 0.2, 2), ["l", -0.3, 0.45, 0.3, 0.45]]},
  dt_loop:{sys:"dt", lb:"Vehicle detection loop (sawn into the lane)", pre:"VL", na:1,
    g:[["p", [-1, -0.25, -0.8, -0.45, 0.8, -0.45, 1, -0.25, 1, 0.25, 0.8, 0.45, -0.8, 0.45, -1, 0.25], 1, 0],
       ["p", [-0.8, -0.2, -0.65, -0.3, 0.65, -0.3, 0.8, -0.2, 0.8, 0.2, 0.65, 0.3, -0.65, 0.3, -0.8, 0.2], 1, 0], ["l", 0, 0.45, 0, 0.95]]},
  dt_vd:{sys:"dt", lb:"Loop detector", pre:"VD",
    g:[_dwR(-0.7, -0.55, 0.7, 0.55, 1), ["p", [-0.45, -0.15, -0.3, -0.3, 0.3, -0.3, 0.45, -0.15, 0.45, 0.15, 0.3, 0.3, -0.3, 0.3, -0.45, 0.15], 1, 0]]},
  dt_base:{sys:"dt", lb:"Headset base station (audio + loop inputs)", pre:"BS",
    g:[_dwR(-0.85, -0.6, 0.85, 0.6, 1), ["a", 0, 0.05, 0.38, 180, 360], _dwR(-0.5, -0.05, -0.3, 0.3, 2), _dwR(0.3, -0.05, 0.5, 0.3, 2)]},
  dt_con:{sys:"dt", lb:"Command console, touchscreen (e.g. PAR Clear 11.6-inch)", pre:"CC",
    g:[_dwR(-0.85, -0.55, 0.85, 0.55, 1), _dwR(-0.7, -0.4, 0.7, 0.4, 2), ["c", 0.78, 0, 0.05, 1]]},
  dt_chg:{sys:"dt", lb:"Headset / battery charger", pre:"CH",
    g:[_dwR(-0.85, -0.45, 0.85, 0.45, 1), _dwR(-0.65, -0.25, -0.25, 0.25, 2), _dwR(-0.15, -0.25, 0.25, 0.25, 2), _dwR(0.35, -0.25, 0.75, 0.25, 2)]},
  dt_tmr:{sys:"dt", lb:"Speed-of-service timer display", pre:"TMR",
    g:[_dwR(-0.95, -0.55, 0.95, 0.55, 2), ["t", "0:45", 0, 0, 0.45, "w"]]},
  dt_kds:{sys:"dt", lb:"Kitchen display (KDS)", pre:"KDS",
    g:[_dwR(-0.9, -0.55, 0.9, 0.55, 1), ["l", -0.6, -0.25, 0.6, -0.25], ["l", -0.6, 0, 0.6, 0], ["l", -0.6, 0.25, 0.6, 0.25]]},
  dt_pos:{sys:"dt", lb:"POS terminal (at the window)", pre:"POS",
    g:[_dwR(-0.8, -0.6, 0.8, 0.6, 1), _dwR(-0.6, -0.4, 0.6, 0.15, 2), ["l", -0.5, 0.35, 0.5, 0.35]]},
  dt_win:{sys:"dt", lb:"Drive-thru service window (sliding)", pre:"DW", na:1,
    g:[_dwR(-1.1, -0.3, 1.1, 0.3, 1), ["l", -1.1, 0, 1.1, 0], ["l", -0.05, -0.3, -0.05, 0.3], ["l", 0.05, -0.15, 1.0, -0.15], ["l", 0.7, -0.3, 1.0, -0.15]]},
  dt_hb:{sys:"dt", lb:"Height clearance bar (gantry)", pre:"HB", na:1,
    g:[_dwR(-0.25, -1.1, 0.25, -0.8, 2), _dwR(-0.25, 0.8, 0.25, 1.1, 2), ["l", 0, -0.8, 0, 0.8], ["t", "H", 0.6, 0, 0.45]]},
  dt_bol:{sys:"dt", lb:"Bollard (steel, concrete-filled)", pre:"BOL", na:1,
    g:[["c", 0, 0, 0.6, 2], ["c", 0, 0, 0.3, 1]]}
});
["dt_lane", "dt_spk", "dt_loop", "dt_vd", "dt_chg", "dt_win", "dt_hb", "dt_bol"].forEach(k => DW_NO_IP.add(k));

// ── Sizes (W × D × H mm, kg; wall = hung on a wall; len = D is the length) ──
// Menu boards: an outdoor 55-inch housing on its pedestal, one to three screens.
Object.assign(DW_MODEL, {
  dt_menu:{st:"dt_menu", def:"m2", clr:[900, 0, 300], ops:[
    {id:"m1", lb:"Single 55-inch screen", W:721,  D:322, H:1922, kg:60, n:1},
    {id:"m2", lb:"Two 55-inch screens",   W:1452, D:322, H:1922, kg:74, n:2},
    {id:"m3", lb:"Three 55-inch screens", W:2184, D:322, H:1922, kg:88, n:3}]},
  dt_pre:{st:"dt_menu", def:"p55", clr:[900, 0, 300], ops:[
    {id:"p55", lb:"Single 55-inch screen", W:721, D:322, H:1922, kg:60, n:1},
    {id:"p46", lb:"Single 46-inch screen", W:620, D:300, H:1800, kg:48, n:1}]},
  dt_spk:{st:"dt_spk", def:"ocd", clr:[600, 0, 300], ops:[
    {id:"post", lb:"Speaker post",                                W:300,  D:250,  H:1500, kg:25},
    {id:"ocd",  lb:"Speaker post with the order screen on top",   W:450,  D:300,  H:2000, kg:40, ocd:1},
    {id:"can",  lb:"Speaker post with screen, under a canopy",    W:1500, D:1200, H:2700, kg:140, ocd:1, can:1}]},
  dt_ocd:{st:"dt_ocd", def:"o16", clr:[600, 0, 300], ops:[
    {id:"o16", lb:"15.6-inch screen on a pedestal", W:450, D:300, H:1800, kg:32},
    {id:"o22", lb:"21.5-inch screen on a pedestal", W:560, D:320, H:1900, kg:40}]},
  // the loop: W across the lane, D along it; n = turns of wire
  dt_loop:{st:"dt_loop", def:"std", ops:[
    {id:"std", lb:"60 × 18 inch (1524 × 457 mm), 6 turns", W:1524, D:457,  H:50, kg:0, n:6},
    {id:"l63", lb:"6 × 3 ft (1829 × 914 mm), 4 turns",     W:1829, D:914,  H:50, kg:0, n:4},
    {id:"bar", lb:"2 × 1 m (barrier / gate), 3 turns",     W:2000, D:1000, H:50, kg:0, n:3}]},
  dt_vd:{st:"dt_box", def:"v1", ops:[
    {id:"v1", lb:"Single-channel, in its box",  W:200, D:100, H:200, kg:1.2, wall:1},
    {id:"v2", lb:"Two-channel, in its box",     W:250, D:110, H:220, kg:1.6, wall:1}]},
  dt_base:{st:"dt_base", def:"b1", clr:[600, 0, 0], ops:[
    {id:"b1", lb:"One lane",                    W:380, D:90,  H:300, kg:3.5, wall:1},
    {id:"b2", lb:"Two lanes (tandem / side by side)", W:440, D:100, H:330, kg:4.5, wall:1}]},
  dt_con:{st:"dt_con", def:"c12", ops:[
    {id:"c12", lb:"11.6-inch touchscreen on the wall", W:300, D:40, H:200, kg:1.4, wall:1}]},
  dt_chg:{st:"dt_chg", def:"c4", ops:[
    {id:"c4", lb:"4 bays (headsets / batteries)", W:300, D:150, H:100, kg:1.5, wall:1},
    {id:"c8", lb:"8 bays (headsets / batteries)", W:520, D:150, H:100, kg:2.5, wall:1}]},
  dt_tmr:{st:"dt_tmr", def:"t32", clr:[0, 0, 0], ops:[
    {id:"t32", lb:"32-inch screen", W:730, D:70, H:430, kg:6,  wall:1},
    {id:"t43", lb:"43-inch screen", W:970, D:70, H:570, kg:10, wall:1}]},
  dt_kds:{st:"dt_kds", def:"k22", ops:[
    {id:"k22", lb:"22-inch screen with bump bar", W:530, D:120, H:330, kg:5, wall:1},
    {id:"k15", lb:"15.6-inch screen",              W:400, D:100, H:260, kg:3, wall:1}]},
  dt_pos:{st:"dt_pos", def:"p15", clr:[600, 0, 0], ops:[
    {id:"p15", lb:"15.6-inch terminal with cash drawer", W:410, D:420, H:420, kg:12, wall:1}]},
  dt_win:{st:"dt_win", def:"s12", clr:[1200, 0, 0], ops:[
    {id:"s12", lb:"Sliding, 1220 × 1220 mm",           W:1220, D:100, H:1220, kg:55, wall:1},
    {id:"s16", lb:"Bi-parting, 1600 × 1220 mm",        W:1600, D:100, H:1220, kg:70, wall:1, bi:1},
    {id:"s09", lb:"Sliding, 915 × 1220 mm (pay window)", W:915, D:100, H:1220, kg:45, wall:1}]},
  dt_hb:{st:"dt_hb", def:"h23", ops:[
    {id:"h21", lb:"Clearance 2.1 m, 4.2 m span", W:4200, D:200, H:2700, kg:180, c:2.1},
    {id:"h23", lb:"Clearance 2.3 m, 4.2 m span", W:4200, D:200, H:2900, kg:190, c:2.3},
    {id:"h25", lb:"Clearance 2.5 m, 4.2 m span", W:4200, D:200, H:3100, kg:200, c:2.5}]},
  dt_bol:{st:"dt_bol", def:"b114", ops:[
    {id:"b114", lb:"Ø 114 mm × 1000 mm above ground", W:114, D:114, H:1000, kg:45},
    {id:"b168", lb:"Ø 168 mm × 1200 mm above ground", W:168, D:168, H:1200, kg:85}]}
});
// The lane has its own size, from its length and width (see dwDtLane).
DW_MODEL.dt_lane = {st:"dt_lane", len:1, def:"lay", ops:[{id:"lay", lb:"Drive-thru lane", D:30000, W:3900, H:150, kg:0}]};
// Where wall equipment sits: the height of its bottom edge (m).
const DW_DT_WALLZ = {dt_vd:1.5, dt_base:1.35, dt_con:1.4, dt_chg:1.15, dt_tmr:2.1, dt_kds:1.45, dt_pos:0.9, dt_win:1.05};

// ── Cables ──────────────────────────────────────────────────────────────────
Object.assign(DW_CABLES, {
  dtaud:{lb:"Drive-thru audio, 2 pairs × 18 AWG shielded (speaker + microphone)", c:"#3949AB", dash:[3, 1], od:7.5},
  dtlp: {lb:"Loop lead-in, 18 AWG XLPE twisted pair", c:"#283593", dash:[1, 1], od:4}
});
if(typeof DW_CB_BYSYS !== "undefined") DW_CB_BYSYS.dt = ["dtaud", "dtlp", "cat6", "cat6o", "spk", "rs485", "pw4", "pw6", "e16"].filter(k => DW_CABLES[k]);
DW_CABLE_BY_SYS.dt = "dtaud";
if(typeof DW_RT_SHORT !== "undefined") Object.assign(DW_RT_SHORT, {dtaud:"Audio 2P 18AWG", dtlp:"Loop 18AWG"});     // v342: whole on the plan's label

// ════════════════════════════════════════════════════════════════════════════
//  The lane and the loop
// ════════════════════════════════════════════════════════════════════════════
function _dwtN(v, def, lo, hi){ let x = Number(v); if(!(isFinite(x)) || v === "" || v == null) x = def; return Math.min(hi, Math.max(lo, x)); }
const DW_DT_KERB = {both:"Kerbs on both sides", left:"Kerb on the left only", right:"Kerb on the right only", none:"No kerbs (painted lines only)"};
// Everything about a lane, in metres.
function dwDtLane(it){
  const p = (it && it.p) || {};
  const len = _dwtN(p.len, 30, 3, 200), wd = _dwtN(p.wd, 3.6, 2.4, 6), sp = _dwtN(p.sp, 6, 4.5, 9);
  const kb = DW_DT_KERB[p.kb] ? p.kb : "both", kw = 0.15;
  const kL = kb === "both" || kb === "left" ? 1 : 0, kR = kb === "both" || kb === "right" ? 1 : 0;
  const cars = Math.floor(len / sp + 1e-9), arrows = Math.max(1, Math.round(len / 10));
  return {p, len, wd, sp, kb, kw, kL, kR, W:wd + (kL + kR) * kw, cars, arrows, area:len * wd, kerbLen:(kL + kR) * len};
}
// A loop's wire and saw cut.
function dwDtLoop(it){
  const S = dwMdSize(it), p = (it && it.p) || {};
  const W = S.W / 1000, D = S.D / 1000, ch = Math.min(0.15, D / 3), turns = S.o.n || 6;
  const perim = 2 * (W + D) - 8 * ch + 4 * Math.SQRT2 * ch;     // corners cut at 45°
  const lg = _dwtN(p.lg, 1, 0, 30);                                 // the lead-in groove to the kerb
  return {S, W, D, ch, turns, perim, lg, wire:perim * turns + 2 * lg, cut:perim + lg, sealant:(perim + lg) * 0.3 * 1.1};
}

if(typeof dwMdSize === "function"){
  const _dwtMdSize = dwMdSize;
  dwMdSize = function(it){
    if(!it || it.k !== "dt_lane") return _dwtMdSize(it);
    const L = dwDtLane(it), M = DW_MODEL.dt_lane;
    const o = {id:"lay", lb:`${dwRound(L.len, 1)} m × ${dwRound(L.wd, 2)} m`, D:L.len * 1000, W:L.W * 1000, H:150, kg:0};
    return {o, M, W:o.W, D:o.D, H:o.H, kg:0, wall:false, sym:(it.p || {}).sz === "sym", custom:false, clr:null, dt:L};
  };
}
let _dwtNote0 = null;     // the size note before this file, for the base station's own line
if(typeof dwMdBoqNote === "function"){
  const _dwtBoqNote = dwMdBoqNote;
  _dwtNote0 = _dwtBoqNote;
  dwMdBoqNote = function(it){ return it && (it.k === "dt_lane" || it.k === "dt_loop" || it.k === "dt_base") ? "" : _dwtBoqNote(it); };
}

// ── The plan: the lane with its kerbs, lines, arrows and car positions; the
//    loop with its cut corners and lead-in ─────────────────────────────────
if(typeof dwMdPrims === "function"){
  const _dwtMdPrims = dwMdPrims;
  dwMdPrims = function(it, d, o, col, out){
    if(!it || (it.k !== "dt_lane" && it.k !== "dt_loop")) return _dwtMdPrims(it, d, o, col, out);
    if(!it.id || (o && o.sym)) return false;
    const F = dwMdFoot(it, d); if(!F) return false;
    const u = F.u, x = F.x, y = F.y, ca = Math.cos(F.a * Math.PI / 180), sa = Math.sin(F.a * Math.PI / 180);
    const X = (px, py) => x + px * ca - py * sa, Y = (px, py) => y + px * sa + py * ca;
    const poly = (pts, z) => pts.flatMap(q => [X(q[0], q[1]), Y(q[0], q[1])]);
    const rect = (x0, y0, x1, y1) => poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    const th = dwTxtH(d), tag = (o && o.label === false) ? "" : (it.tag || "");
    let sub = "", ex = F.hd, ey = F.hw;
    if(it.k === "dt_lane"){
      const L = F.S.dt, hl = L.len / 2 * u, hw = L.wd / 2 * u, k = L.kw * u;
      out.push({t:"p", pts:rect(-hl, -hw, hl, hw), z:true, st:col, fi:dwHexMix(col, 0.9), lw:0.2});
      if(L.kL) out.push({t:"p", pts:rect(-hl, -hw - k, hl, -hw), z:true, st:"#757575", fi:"#BDBDBD", lw:0.15});
      if(L.kR) out.push({t:"p", pts:rect(-hl, hw, hl, hw + k), z:true, st:"#757575", fi:"#BDBDBD", lw:0.15});
      const e = 0.15 * u;      // the painted edge lines, 150 mm in
      [-1, 1].forEach(s => out.push({t:"p", pts:poly([[-hl, s * (hw - e)], [hl, s * (hw - e)]]), z:false, st:col, lw:0.35, dash:null}));
      // car positions, counted back from the front (+x) end
      for(let i = 1; i < L.cars; i++){ const cx = hl - i * L.sp * u; out.push({t:"p", pts:poly([[cx, -hw + e], [cx, hw - e]]), z:false, st:col, lw:0.12, dash:[1.5, 1.5]}); }
      // arrows down the middle, pointing the way the cars go (+x)
      for(let i = 0; i < L.arrows; i++){
        const cx = -hl + (i + 0.5) * (2 * hl / L.arrows), a = Math.min(2.5 * u, hl / L.arrows), w = Math.min(0.6 * u, hw * 0.4);
        out.push({t:"p", pts:poly([[cx - a / 2, -w * 0.22], [cx + a * 0.1, -w * 0.22], [cx + a * 0.1, -w * 0.6], [cx + a / 2, 0], [cx + a * 0.1, w * 0.6], [cx + a * 0.1, w * 0.22], [cx - a / 2, w * 0.22]]),
          z:true, st:col, fi:col, lw:0.1});
      }
      sub = `${dwRound(L.len, 1)} m · ${L.cars} cars at ${dwRound(L.sp, 1)} m`;
      ex = hl; ey = hw + k;
    } else {
      const Q = dwDtLoop(it), hd = Q.D / 2 * u, hw = Q.W / 2 * u, c = Q.ch * u;
      const ring = (h, w, cc) => poly([[-h + cc, -w], [h - cc, -w], [h, -w + cc], [h, w - cc], [h - cc, w], [-h + cc, w], [-h, w - cc], [-h, -w + cc]]);
      out.push({t:"p", pts:ring(hd, hw, c), z:true, st:col, lw:0.4, dash:null});
      const g = Math.min(hd, hw) * 0.18;
      out.push({t:"p", pts:ring(hd - g, hw - g, Math.max(0, c - g * 0.4)), z:true, st:col, lw:0.15, dash:[1, 0.8]});
      if(Q.lg > 0) out.push({t:"p", pts:poly([[0, hw], [0, hw + Q.lg * u]]), z:false, st:col, lw:0.3, dash:[2, 1]});
      sub = `${Q.turns} turns, ${dwRound(Q.wire, 1)} m of wire`;
    }
    if(tag){
      const L2 = DW_LABEL_POS[it.lp] || DW_LABEL_POS.br, gap = dwSymR(d) * 0.15;
      const exx = Math.abs(ex * ca) + Math.abs(ey * sa), eyy = Math.abs(ex * sa) + Math.abs(ey * ca);
      const tx = x + Math.sign(L2[0]) * (exx + gap), ty = y + Math.sign(L2[1]) * (eyy + gap);
      out.push({t:"x", s:tag, x:tx, y:ty, h:th, r:0, al:L2[2], va:L2[3], co:col, b:true});
      out.push({t:"x", s:sub, x:tx, y:ty + (L2[3] === "b" ? th * 1.25 : -th * 1.25), h:th * 0.8, r:0, al:L2[2], va:L2[3], co:col, b:false});
    }
    return true;
  };
}

// ── Properties ──────────────────────────────────────────────────────────────
function _dwtNum(fl, lb, v, ph){
  const ed = _dwE && _dwE.canEdit;
  return _dwFld(lb, `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwSetP(${jsArg(fl)},this.value,1,1)"` : "disabled"}>`);
}
function dwDtLaneHTML(it){
  const L = dwDtLane(it), p = it.p || {};
  return `<div class="dw-sec"><div class="dw-sh">Drive-thru lane</div>
    <div class="dw-grid2">${_dwtNum("p.len", "Length (m)", p.len, L.len)}${_dwtNum("p.wd", "Width between kerbs (m)", p.wd, L.wd)}
    ${_dwtNum("p.sp", "Space for one car (m)", p.sp, L.sp)}
    ${_dwFld("Kerbs", _dwSel("p.kb", L.kb, Object.keys(DW_DT_KERB).map(k => [k, DW_DT_KERB[k]]), true))}</div>
    <div class="dw-kv"><div><span>Cars that fit</span><b>${L.cars}</b></div>
      <div><span>Lane surface</span><b>${dwRound(L.area, 1)} m²</b></div>
      ${L.kerbLen ? `<div><span>Kerb</span><b>${dwRound(L.kerbLen, 1)} m</b></div>` : ""}
      <div><span>Painted arrows</span><b>${L.arrows}</b></div></div>
    <div class="dw-note">The cars go the way the arrows point (the lane's front, +x). For a bend, put lanes end to end. A lane is usually 3.0–3.6 m wide, with about 6 m for each car in the queue; the local rules and the site plan decide.</div></div>`;
}
function _dwtTip(it){
  const S = dwMdSize(it), o = S && S.o || {};
  const t = {
    dt_menu:"Set it 1–2 car lengths before the speaker post, angled to the driver; its screens need power and a network point in the pedestal.",
    dt_pre:"Before the menu board, where the queue waits, so the order is ready at the speaker post.",
    dt_spk:"The driver's window lines up with the speaker: about 1.0–1.25 m above the lane, the post on the driver's side. The loop's rear edge sits 0.3–0.6 m ahead of the post.",
    dt_ocd:"Right next to the speaker post, at the driver's eye height, so the order can be checked before driving on.",
    dt_loop:"Long side across the lane, about 0.3–0.45 m from the kerb; keep 0.9 m from steel bars and other metal. Twist the lead-in (about 5 turns a foot) and run it in conduit to the detector.",
    dt_vd:"One channel per loop; near the base station, which often has the detector boards built in.",
    dt_base:"About 1.5 m up, at least 1 m from large metal and within 2 m of a socket. Speaker and microphone each on their own shielded pair.",
    dt_con:"Where the crew can reach it: settings, volume, headsets and the timer. In the PAR Clear system it is an 11.6-inch touchscreen that keeps working offline.",
    dt_chg:"Next to the base station; keep one spare charged battery for each headset.",
    dt_tmr:"Where the whole crew sees it: the time of the car at the window and the average of the hour.",
    dt_kds:"Over the assembly line, angled down to the crew.",
    dt_pos:"At the service window, on the counter, with its cash drawer under it.",
    dt_win:"Sill about 1.05 m above the lane, the opening on the driver's side, the air curtain above it inside.",
    dt_hb:"Before the lane starts, so a tall vehicle stops before it reaches the canopy or the window.",
    dt_bol:"Along the lane edge in front of the speaker post, the menu board and the window, set in concrete."
  }[it.k];
  return t ? `<div class="dw-note">${t}</div>` : "";
}
if(typeof dwMdHTML === "function"){
  const _dwtMdHTML = dwMdHTML;
  dwMdHTML = function(it){
    if(it && it.k === "dt_lane") return dwDtLaneHTML(it);
    const h = _dwtMdHTML(it);
    if(!it || !/^dt_/.test(it.k) || !h) return h;
    let x = "";
    if(it.k === "dt_loop"){
      const Q = dwDtLoop(it), p = it.p || {};
      x = `<div class="dw-grid2">${_dwtNum("p.lg", "Lead-in groove to the kerb (m)", p.lg, Q.lg)}</div>
        <div class="dw-kv"><div><span>Loop wire (18 AWG XLPE)</span><b>${dwRound(Q.wire, 1)} m</b></div><div><span>Saw cut</span><b>${dwRound(Q.cut, 1)} m</b></div>
        <div><span>Sealant</span><b>≈ ${dwRound(Q.sealant, 1)} L</b></div></div>`;
    } else if(it.k === "dt_base"){
      const p = it.p || {};
      x = `<div class="dw-grid2">${_dwtNum("p.hs", "Wireless headsets", p.hs, 4)}</div>`;
    }
    return h.replace(/<\/div>\s*$/, `${x}${_dwtTip(it)}</div>`);
  };
}

// ── BOQ ─────────────────────────────────────────────────────────────────────
function dwDtBoq(it, d, add){
  const sys = DW_SYS.dt.lb, p = it.p || {};
  if(it.k === "dt_lane"){
    const L = dwDtLane(it);
    add("dtasph", ["", "Drive-thru lane surface (asphalt / concrete)", "", sys, "m²", dwRound(L.area, 1)]);
    add("dtline", ["", "Painted edge line, white 100 mm (thermoplastic)", "", sys, "m", dwRound(L.len * 2, 1)]);
    add("dtarrow", ["", "Painted direction arrow", "", sys, "No.", L.arrows]);
    if(L.kerbLen) add("dtkerb", ["", "Kerb, precast concrete 150 × 150 mm", "", sys, "m", dwRound(L.kerbLen, 1)]);
    return true;
  }
  if(it.k === "dt_loop"){
    const Q = dwDtLoop(it);
    add("dtloop|" + Q.S.o.id, ["", `Vehicle detection loop, ${Q.S.o.lb}`, p.m || "", sys, "No.", 1]);
    add("dtlwire", ["", "Loop wire, 18 AWG XLPE (one continuous length, loop + lead-in)", "", sys, "m", dwRound(Q.wire, 1)]);
    add("dtlcut", ["", "Saw cut in the lane, 6 mm wide, 40–55 mm deep (loop + lead-in groove)", "", sys, "m", dwRound(Q.cut, 1)]);
    add("dtlseal", ["", "Loop sealant (flexible, for saw cuts)", "", sys, "L", dwRound(Q.sealant, 1)]);
    return true;
  }
  if(it.k === "dt_base"){
    const n = Math.round(_dwtN(p.hs, 4, 0, 40)), note = _dwtNote0 ? _dwtNote0(it) : "";
    add("dt_base|" + (p.m || "") + "|" + note, ["", DW_KINDS.dt_base.lb + note, p.m || "", sys, "No.", 1]);
    if(n){
      add("dths", ["", "Wireless headset, DECT (e.g. PAR Clear)", "", sys, "No.", n]);
      add("dthsb", ["", "Spare headset battery", "", sys, "No.", n]);
    }
    return true;
  }
  return false;
}
if(typeof dwCbItemBoq === "function"){
  const _dwtItemBoq = dwCbItemBoq;
  dwCbItemBoq = function(it, d, add){
    if(it && /^dt_/.test(it.k)){
      const own = dwDtBoq(it, d, add);
      if(own) return true;
    }
    return _dwtItemBoq(it, d, add);
  };
}

// ── Where the loops sit: the check behind the Excel sheet ───────────────────
// For each speaker post: the nearest loop within 5 m, how far its rear edge
// is ahead of the post (0.3–0.6 m is right), and the distance to the window.
function dwDtChecks(d){
  const u = typeof dwUpm === "function" ? dwUpm(d) : 0, items = (d && d.items) || [];
  const loops = items.filter(it => it.k === "dt_loop"), wins = items.filter(it => it.k === "dt_win");
  const at = it => [Number(it.x) || 0, Number(it.y) || 0];
  // v347: "ahead" is the way the cars go. A loop looks the same turned by 180°, so the lane it is cut into
  // says it, not the loop's own angle: with the cars going left a right loop read "move the loop forward".
  const back = l => { const q = at(l); return items.some(n => { if(n.k !== "dt_lane" || !u) return false;
    const L = dwDtLane(n), a = (Number(n.a) || 0) * Math.PI / 180, p = at(n), x = (q[0] - p[0]) / u, y = (q[1] - p[1]) / u;
    return Math.abs(x * Math.cos(a) + y * Math.sin(a)) <= L.len / 2 && Math.abs(y * Math.cos(a) - x * Math.sin(a)) <= L.W / 2 && Math.cos(a - (Number(l.a) || 0) * Math.PI / 180) < -0.1; }); };
  return items.filter(it => it.k === "dt_spk").map(sp => {
    const s = at(sp); let best = null, bd = Infinity;
    loops.forEach(l => { const q = at(l), dd = Math.hypot(q[0] - s[0], q[1] - s[1]); if(dd < bd){ bd = dd; best = l; } });
    let ahead = null, side = null;
    if(best && u && bd <= 5 * u){
      const q = at(best), a = ((Number(best.a) || 0) + (back(best) ? 180 : 0)) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
      const lx = ((s[0] - q[0]) * ca + (s[1] - q[1]) * sa) / u, ly = (-(s[0] - q[0]) * sa + (s[1] - q[1]) * ca) / u;
      ahead = -dwDtLoop(best).D / 2 - lx; side = ly;
    } else best = null;
    let win = null, wd = Infinity;
    wins.forEach(w => { const q = at(w), dd = Math.hypot(q[0] - s[0], q[1] - s[1]); if(dd < wd){ wd = dd; win = w; } });
    const wm = win && u ? wd / u : null;
    const ok = ahead == null ? "no loop within 5 m" : ahead >= 0.3 - 1e-6 && ahead <= 0.61 + 1e-6 ? "OK" : ahead < 0.3 ? "move the loop forward" : "move the loop back";
    return {sp, loop:best, ahead, side, ok, win, wm, cars:wm != null ? Math.floor(wm / 6) : null};
  });
}
if(typeof dwArchSheets === "function"){
  const _dwtSheets = dwArchSheets;
  dwArchSheets = function(d, sheet){
    _dwtSheets.apply(this, arguments);
    try{
      const I = (d.items || []), lanes = I.filter(it => it.k === "dt_lane"), C = dwDtChecks(d);
      if(!lanes.length && !C.length) return;
      const rows = [];
      lanes.forEach(it => { const L = dwDtLane(it);
        rows.push(["Lane", it.tag || "", `${dwRound(L.len, 1)} × ${dwRound(L.wd, 2)} m`, `${L.cars} cars at ${dwRound(L.sp, 1)} m`, DW_DT_KERB[L.kb], ""]); });
      if(lanes.length > 1){ const t = lanes.reduce((s, it) => { const L = dwDtLane(it); s.l += L.len; s.c += L.cars; return s; }, {l:0, c:0});
        rows.push(["Lanes in all", "", `${dwRound(t.l, 1)} m`, `${t.c} cars`, "", ""]); }
      C.forEach(c => {
        rows.push(["Order point", c.sp.tag || "", c.loop ? `loop ${c.loop.tag || ""}: rear edge ${dwRound(c.ahead, 2)} m ahead of the post` : "—", "0.3–0.6 m ahead", c.ok, c.ok === "OK" ? "" : "check"]);
        if(c.win) rows.push(["Order point to window", `${c.sp.tag || ""} → ${c.win.tag || ""}`, `${dwRound(c.wm, 1)} m in a straight line`, `≈ ${c.cars} cars between`, "", ""]);
      });
      sheet("Drive-thru", "Drive-thru lanes and order points (typical figures — the maker's installation guide and the site decide)", ["Item", "Tag", "Measure", "Rule / capacity", "Result", "Check"], rows);
    }catch(e){ console.warn("dt sheet", e); }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  Calculator (a tab of the calculators in 52): how many cars the lane holds
//  at the busy hour.
// ════════════════════════════════════════════════════════════════════════════
function dwDtCalcDefaults(d){
  const I = (d && d.items) || [], lanes = I.filter(it => it.k === "dt_lane").map(dwDtLane);
  const pts = I.filter(it => it.k === "dt_spk").length;
  return {cph:50, ot:40, pw:0, wt:50, ln:Math.max(1, pts || 1), sp:lanes.length ? lanes[0].sp : 6, av:dwRound(lanes.reduce((s, L) => s + L.len, 0), 1) || 0};
}
function dwDtCalc(V){
  const n = (v, def) => typeof _dwcN === "function" ? _dwcN(v, def) : (isFinite(parseFloat(v)) ? parseFloat(v) : def);
  const cph = Math.max(0, n(V.cph, 50)), ot = Math.max(1, n(V.ot, 40)), pw = Math.max(0, n(V.pw, 0)), wt = Math.max(1, n(V.wt, 50)), ln = Math.max(1, Math.round(n(V.ln, 1))), sp = Math.max(3, n(V.sp, 6)), av = Math.max(0, n(V.av, 0));
  const slow = Math.max(ot, pw, wt), mu = 3600 / slow, lam = cph / ln, rho = lam / mu;
  const over = rho >= 1;
  // cars in the lane that are not passed more than 1 time in 20 (a single queue, random arrivals)
  const n95 = over ? Infinity : rho <= 0 ? 0 : Math.max(0, Math.ceil(Math.log(0.05) / Math.log(rho)) - 1);
  const wq = over ? Infinity : rho <= 0 ? 0 : rho / (mu - lam) * 3600;            // seconds of waiting, on average
  const stack = n95 === Infinity ? Infinity : (n95 + 1) * sp;                       // from the window back
  const sos = ot + pw + wt + (over ? 0 : wq);
  // v347: the queue is that of one order point, and it was compared with all the lanes together: two lanes of 30 m "held" a queue of 54 m
  return {cph, ot, pw, wt, ln, sp, av, avLn:av / ln, slow, cap:mu * ln, rho, over, n95, wq, stack, sos, fits:av > 0 && stack !== Infinity ? av / ln >= stack : null};
}
function dwDtCalcBody(V, inp){
  return `<div class="dw-2">${inp("dt", "cph", "Cars in the busiest hour", V.cph)}${inp("dt", "ln", "Order points (lanes)", V.ln)}</div>
    <div class="dw-2">${inp("dt", "ot", "Time to order (s)", V.ot)}${inp("dt", "pw", "Time at a separate pay window (s, 0 if none)", V.pw)}</div>
    <div class="dw-2">${inp("dt", "wt", "Time at the pick-up window (s)", V.wt)}</div>
    <div class="dw-2">${inp("dt", "sp", "Space for one car (m)", V.sp)}${inp("dt", "av", "Lane length on the drawing, all lanes (m)", V.av)}</div>
    <div class="dw-note">The slowest step sets how many cars an hour go through. With two or more order points, each is taken to have its own lane and its own window, and an equal part of the length. Cars come at random, so the queue is worked out as a single line (M/M/1). Estimates for planning: count the cars of a similar branch, and the local rules decide the queue length.</div>`;
}
function dwDtCalcResult(V, li){
  const R = dwDtCalc(V);
  if(R.over) return li("Cars an hour the lane can serve", _dwcFmt(R.cap, 0)) + `<div class="dw-warn">More cars come than the lane can serve: the queue keeps growing. Shorten the slowest step, or add an order point or a window.</div>`;
  return li("Cars an hour the lane can serve", _dwcFmt(R.cap, 0)) + li("How busy", `${_dwcFmt(R.rho * 100, 0)} %`)
    + li("Average wait in the queue", `${_dwcFmt(R.wq, 0)} s`) + li("Time from ordering to leaving", `≈ ${_dwcFmt(R.sos, 0)} s`)
    + li("Queue to plan for (19 times in 20)", `${R.n95} cars`) + li(R.ln > 1 ? "Lane needed for each order point, from the window back" : "Lane needed from the window back", `${_dwcFmt(R.stack, 1)} m`)
    + (R.ln > 1 && R.av ? li("On the drawing for each order point", `${_dwcFmt(R.avLn, 1)} m`) : "")
    + (R.fits === false ? `<div class="dw-warn">The lanes on this drawing are shorter than that: the queue would reach the street.</div>` : "");
}
function dwDtCalcRows(V, rows){
  const R = dwDtCalc(V);
  rows.push({sec:"Drive-thru"}, {hd:["ITEM", "VALUE", "BASIS"]});
  rows.push(["Cars in the busiest hour", _dwcFmt(R.cph, 0), `${R.ln} order point(s)`]);
  rows.push(["Slowest step", `${_dwcFmt(R.slow, 0)} s`, `order ${R.ot} s${R.pw ? `, pay ${R.pw} s` : ""}, pick-up ${R.wt} s`]);
  rows.push(["Cars an hour the lane can serve", _dwcFmt(R.cap, 0), "3600 ÷ slowest step × order points"]);
  if(R.over){ rows.push(["Result", "The queue keeps growing", "More cars come than the lane can serve"]); return; }
  rows.push(["How busy", `${_dwcFmt(R.rho * 100, 0)} %`, "cars an hour ÷ cars served an hour"]);
  rows.push(["Average wait", `${_dwcFmt(R.wq, 0)} s`, "single queue, random arrivals (M/M/1)"]);
  rows.push(["Queue to plan for", `${R.n95} cars`, "not passed more than 1 time in 20"]);
  rows.push(["Lane needed", `${_dwcFmt(R.stack, 1)} m${R.ln > 1 ? " for each order point" : ""}`, `${R.n95 + 1} cars × ${R.sp} m, from the window back`]);
  if(R.av) rows.push(["Lanes on the drawing", `${_dwcFmt(R.av, 1)} m${R.ln > 1 ? `, ${_dwcFmt(R.avLn, 1)} m for each order point` : ""}`, R.fits ? "long enough" : "shorter than needed"]);
}

// ════════════════════════════════════════════════════════════════════════════
//  3D — real models drawn in code. x = depth (the front at +x), y = width.
// ════════════════════════════════════════════════════════════════════════════
function _dw3DtLane(K, it){
  const L = dwDtLane(it), g = new THREE.Group(), len = L.len, hw = L.wd / 2;
  K.box(g, 0, 0, 0, len, L.wd, 0.01, "#3B3F44");                                                    // the surface
  [-1, 1].forEach(s => K.box(g, 0, s * (hw - 0.2), 0.01, len, 0.1, 0.002, "#F2F2EE"));              // edge lines
  if(L.kL) K.box(g, 0, -hw - L.kw / 2, 0, len, L.kw, 0.15, "#BFBDB6");
  if(L.kR) K.box(g, 0, hw + L.kw / 2, 0, len, L.kw, 0.15, "#BFBDB6");
  for(let i = 0; i < L.arrows; i++){
    const cx = -len / 2 + (i + 0.5) * len / L.arrows, a = Math.min(2.5, len / L.arrows * 0.8);
    K.box(g, cx - a * 0.15, 0, 0.01, a * 0.7, 0.15, 0.002, "#F2F2EE");                               // the shaft
    [-1, 1].forEach(s => { const m = K.box(g, cx + a * 0.3, s * 0.14, 0.01, a * 0.32, 0.12, 0.002, "#F2F2EE"); if(m) m.rotation.z = s * 0.7; });
  }
  return g;
}
function _dw3DtLoop(K, it){
  const Q = dwDtLoop(it), g = new THREE.Group(), hd = Q.D / 2, hw = Q.W / 2, c = Q.ch, s = 0.012, col = "#16181A";
  K.box(g, -hd, 0, 0.011, s, Q.W - 2 * c, 0.002, col); K.box(g, hd, 0, 0.011, s, Q.W - 2 * c, 0.002, col);
  K.box(g, 0, -hw, 0.011, Q.D - 2 * c, s, 0.002, col); K.box(g, 0, hw, 0.011, Q.D - 2 * c, s, 0.002, col);
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { const m = K.box(g, a * (hd - c / 2), b * (hw - c / 2), 0.011, c * Math.SQRT2, s, 0.002, col); if(m) m.rotation.z = a * b > 0 ? -Math.PI / 4 : Math.PI / 4; });
  if(Q.lg > 0) K.box(g, 0, hw + Q.lg / 2, 0.011, s, Q.lg, 0.002, col);                              // the lead-in groove
  return g;
}
// A menu board: housings with portrait screens on a pedestal.
function _dw3DtMenu(K, D, W, H, n){
  const g = new THREE.Group(), body = "#2A2E33", foot = 0.45, pw = W / n;
  K.box(g, 0, 0, -0.02, D + 0.2, W + 0.1, 0.02, "#B9B6AE");                                           // the footing
  [-1, 1].forEach(s => K.box(g, -0.02, s * (W / 2 - 0.12), 0, 0.16, 0.14, foot, "#3A3F45"));           // the legs
  if(n > 2) K.box(g, -0.02, 0, 0, 0.16, 0.14, foot, "#3A3F45");
  K.box(g, 0, 0, foot, D, W, H - foot - 0.08, body);                                                    // the housings
  K.box(g, 0.01, 0, H - 0.08, D + 0.06, W + 0.04, 0.08, "#3949AB");                                    // the header band
  for(let i = 0; i < n; i++){
    const yc = -W / 2 + pw * (i + 0.5), sw = pw - 0.1, sh = Math.min(1.24, H - foot - 0.3);
    K.box(g, D / 2 + 0.002, yc, foot + 0.12, 0.006, sw, sh, "#0E1114");                               // the bezel
    K.box(g, D / 2 + 0.006, yc, foot + 0.14, 0.004, sw - 0.04, sh - 0.04, "#F5EFE0", {glow:1});        // the screen
    // the menu on it: a picture at the top and rows of items
    K.box(g, D / 2 + 0.009, yc, foot + 0.14 + sh * 0.62, 0.003, sw - 0.1, sh * 0.3, ["#C62828", "#EF6C00", "#2E7D32"][i % 3], {glow:1});
    for(let r = 0; r < 6; r++) K.box(g, D / 2 + 0.009, yc - sw * 0.12, foot + 0.2 + r * sh * 0.085, 0.003, sw * 0.6, sh * 0.03, "#4E342E");
    for(let r = 0; r < 6; r++) K.box(g, D / 2 + 0.009, yc + sw * 0.34, foot + 0.2 + r * sh * 0.085, 0.003, sw * 0.14, sh * 0.03, "#B71C1C");
  }
  K.slats(g, -D / 2 - 0.004, 0, foot + 0.2, "x", W * 0.8, 0.3, 6, "#1A1D21", 0.006);                  // the vents at the back
  return g;
}
// The speaker post: grille and microphone at the driver's window, the order
// screen on top, a canopy over it if chosen.
function _dw3DtSpk(K, D, W, H, o){
  const g = new THREE.Group(), pw = Math.min(0.3, W), pd = Math.min(0.25, D), body = "#2B2F34";
  K.box(g, 0, 0, 0, 0.32, 0.32, 0.012, "#5B636B");                                                   // the base plate
  const top = o.ocd ? 1.45 : Math.min(H, 1.5);
  K.box(g, 0, 0, 0.012, pd, pw, top - 0.012, body);
  K.box(g, pd / 2 + 0.002, 0, 0.95, 0.006, pw * 0.8, 0.32, "#1C1F22");                               // the speaker panel
  for(let i = 0; i < 7; i++) K.cyl(g, pd / 2 + 0.006, 0, 1.0 + i * 0.03, 0.08 - Math.abs(i - 3) * 0.012, 0.004, "#3E444A", "x");   // the grille
  K.cyl(g, pd / 2 + 0.012, 0, 1.3, 0.016, 0.03, "#0B0C0E", "x");                                     // the microphone
  K.box(g, pd / 2 + 0.004, -pw * 0.3, 1.36, 0.004, 0.03, 0.012, "#43A047", {glow:1});
  K.box(g, pd / 2 + 0.002, 0, 0.3, 0.006, pw * 0.7, 0.4, "#3949AB");                                // a colour panel (no logos)
  if(o.ocd){
    const sw = 0.42, sh = 0.36;
    K.box(g, 0.0, 0, top, Math.max(pd, 0.18), sw + 0.03, sh + 0.08, "#24282C");
    K.box(g, Math.max(pd, 0.18) / 2 + 0.002, 0, top + 0.05, 0.004, sw - 0.02, sh - 0.04, "#E8F1F8", {glow:1});
    for(let r = 0; r < 4; r++) K.box(g, Math.max(pd, 0.18) / 2 + 0.005, -0.05, top + 0.1 + r * 0.06, 0.003, sw * 0.6, 0.018, "#263238");
    K.box(g, Math.max(pd, 0.18) / 2 + 0.005, 0.12, top + 0.1, 0.003, 0.1, 0.02, "#2E7D32");
    K.box(g, -0.02, 0, top + sh + 0.08, Math.max(pd, 0.18) + 0.1, sw + 0.12, 0.03, "#3949AB");         // the hood
  }
  if(o.can){
    const cx = -D / 2 + 0.1;
    K.box(g, cx, W / 2 - 0.1, 0, 0.12, 0.12, H - 0.15, "#5B636B");
    K.box(g, cx, -W / 2 + 0.1, 0, 0.12, 0.12, H - 0.15, "#5B636B");
    K.box(g, 0, 0, H - 0.15, D, W, 0.15, "#3949AB");                                                  // the canopy
    K.box(g, 0, 0, H - 0.17, D - 0.06, W - 0.06, 0.02, "#ECEFF1");
    K.box(g, 0, 0, H - 0.19, 0.6, 0.08, 0.02, "#FFFDE7", {glow:1});                                   // the light under it
  }
  return g;
}
function _dw3DtOcd(K, D, W, H){
  const g = new THREE.Group(), sh = Math.min(0.5, H * 0.26), sw = W - 0.06;
  K.box(g, 0, 0, 0, 0.3, 0.3, 0.012, "#5B636B");
  K.box(g, 0, 0, 0.012, 0.12, 0.12, H - sh - 0.1, "#2B2F34");                                       // the pedestal
  K.box(g, 0, 0, H - sh - 0.1, D, W, sh + 0.1, "#24282C");                                           // the housing
  K.box(g, D / 2 + 0.002, 0, H - sh - 0.04, 0.004, sw - 0.04, sh - 0.04, "#E8F1F8", {glow:1});
  for(let r = 0; r < 4; r++) K.box(g, D / 2 + 0.005, -0.04, H - sh + 0.02 + r * sh * 0.18, 0.003, sw * 0.6, 0.02, "#263238");
  K.box(g, -0.02, 0, H, D + 0.08, W + 0.06, 0.025, "#3949AB");
  return g;
}
// Boxes on the wall and in the booth.
function _dw3DtBox(K, D, W, H, k, o){
  const g = new THREE.Group(), fx = D / 2;
  if(k === "dt_base"){
    K.box(g, 0, 0, 0, D, W, H, "#1F2327");
    K.box(g, fx + 0.002, 0, H * 0.58, 0.004, W * 0.6, H * 0.22, "#82C4E8", {glow:1});                  // the screen
    for(let i = 0; i < 6; i++) K.box(g, fx + 0.003, -W * 0.3 + i * W * 0.12, H * 0.32, 0.006, W * 0.08, H * 0.07, "#9AA2AA");
    for(let i = 0; i < 4; i++) _dwpLed(K.box(g, fx + 0.004, -W * 0.36 + i * 0.03, H * 0.88, 0.003, 0.014, 0.014, i ? "#43A047" : "#FBC02D", {glow:1}), i, 0.007);      // v366: noted, so that the walk lights them
    K.cyl(g, fx + 0.01, W * 0.34, H * 0.15, 0.025, 0.02, "#3949AB", "x");                             // the volume knob
    for(let i = 0; i < 6; i++) K.cyl(g, 0, -W * 0.3 + i * W * 0.12, -0.02, 0.008, 0.02, "#2B2F33");
  } else if(k === "dt_con"){
    K.box(g, -fx + 0.01, 0, H * 0.2, 0.02, W * 0.5, H * 0.6, "#5B636B");                              // the wall bracket
    K.box(g, 0.01, 0, 0, D - 0.02, W, H, "#111417");
    K.box(g, fx + 0.001, 0, H * 0.08, 0.003, W * 0.92, H * 0.84, "#3F7FBF", {glow:1});               // the touchscreen
    for(let r = 0; r < 2; r++) for(let c = 0; c < 4; c++) K.box(g, fx + 0.004, -W * 0.33 + c * W * 0.22, H * 0.2 + r * H * 0.36, 0.002, W * 0.17, H * 0.24, "#D6E6F5", {glow:1});
  } else if(k === "dt_chg"){
    const n = o.n || (W > 0.4 ? 8 : 4);
    K.box(g, 0, 0, 0, D, W, H, "#2A2E33");
    for(let i = 0; i < n; i++){
      const y = -W / 2 + W * (i + 0.5) / n;
      K.box(g, 0.01, y, H, D * 0.5, W / n * 0.7, 0.07, "#3C4248");                                    // a battery in its bay
      _dwpLed(K.box(g, fx + 0.002, y, H * 0.4, 0.004, 0.012, 0.012, i % 3 === 2 ? "#FB8C00" : "#43A047", {glow:1}), i, 0.006);
    }
  } else if(k === "dt_tmr" || k === "dt_kds"){
    K.box(g, -fx + 0.01, 0, H * 0.25, 0.02, W * 0.3, H * 0.5, "#5B636B");
    K.box(g, 0.005, 0, 0, D - 0.03, W, H, "#0F1113");
    K.box(g, fx - 0.024, 0, H * 0.04, 0.004, W * 0.94, H * 0.92, k === "dt_tmr" ? "#101820" : "#F4F6F8", {glow:1});
    if(k === "dt_tmr"){
      for(let i = 0; i < 4; i++) K.box(g, fx - 0.02, -W * 0.3 + i * W * 0.2, H * 0.35, 0.003, W * 0.14, H * 0.35, i === 1 ? "#43A047" : "#66BB6A", {glow:1});
      K.box(g, fx - 0.02, 0, H * 0.12, 0.003, W * 0.7, H * 0.08, "#FBC02D", {glow:1});
    } else {
      for(let c = 0; c < 4; c++){
        K.box(g, fx - 0.02, -W * 0.36 + c * W * 0.24, H * 0.78, 0.003, W * 0.2, H * 0.1, c === 0 ? "#E53935" : "#1E88E5");
        for(let r = 0; r < 4; r++) K.box(g, fx - 0.02, -W * 0.36 + c * W * 0.24, H * 0.18 + r * H * 0.13, 0.003, W * 0.18, H * 0.05, "#90A4AE");
      }
      K.box(g, fx, 0, -0.06, 0.06, W * 0.7, 0.04, "#2B2F33");                                          // the bump bar
    }
  } else if(k === "dt_pos"){
    K.box(g, -0.05, 0, 0, D * 0.75, W, 0.1, "#2B2F33");                                               // the cash drawer
    K.box(g, -0.05, 0, 0.1, 0.16, 0.18, 0.02, "#30353B");                                              // the stand
    K.box(g, -0.05, 0, 0.12, 0.05, 0.06, 0.12, "#30353B");
    const s = K.box(g, 0.0, 0, 0.2, 0.04, 0.37, 0.24, "#111417"); if(s) s.rotation.y = -0.35;           // the screen, tilted back
    const f = K.box(g, 0.024, 0, 0.214, 0.004, 0.34, 0.21, "#BFD7EA", {glow:1}); if(f) f.rotation.y = -0.35;
    K.box(g, fx - 0.06, W * 0.3, 0.1, 0.1, 0.1, 0.04, "#2B2F33");                                      // the card reader
  } else if(k === "dt_win"){
    const fr = "#B0B6BC", t = 0.05, mv = m => { if(m && m.userData) m.userData.mv = "wsl"; return m; };      // v366: the half that slides
    K.box(g, 0, 0, 0, D, W, t, fr); K.box(g, 0, 0, H - t, D, W, t, fr);
    K.box(g, 0, -W / 2 + t / 2, 0, D, t, H, fr); K.box(g, 0, W / 2 - t / 2, 0, D, t, H, fr);
    if(D > 0.14){                                                                                      // v342: as deep as its wall: dark behind the glass, on both faces
      [-1, 1].forEach(s => { K.box(g, s * (fx - 0.02), 0, t, 0.006, W - 2 * t, H - 2 * t, "#26343E");
        K.box(g, s * (fx - 0.012), -W / 4, t, 0.006, W / 2 - t, H - 2 * t, "#9FC8DB", {op:0.45}); mv(K.box(g, s * (fx - 0.004), W / 4 - (o.bi ? 0 : 0.1), t, 0.006, W / 2 - t, H - 2 * t, "#9FC8DB", {op:0.45}));
        K.box(g, s * (fx - 0.006), 0, t, 0.02, 0.035, H - 2 * t, fr); });
    } else if(o.bi){
      K.box(g, 0.02, -W / 4, t, 0.012, W / 2 - t, H - 2 * t, "#9FC8DB", {op:0.35});
      mv(K.box(g, 0.035, W / 4, t, 0.012, W / 2 - t, H - 2 * t, "#9FC8DB", {op:0.35}));
      K.box(g, 0.028, 0, t, 0.03, 0.03, H - 2 * t, fr);
    } else {
      K.box(g, 0.02, -W / 4, t, 0.012, W / 2 - t, H - 2 * t, "#9FC8DB", {op:0.35});                   // fixed half
      mv(K.box(g, 0.035, W / 4 - 0.1, t, 0.012, W / 2 - t, H - 2 * t, "#9FC8DB", {op:0.35}));             // sliding half, partly open
      mv(K.box(g, 0.05, W / 4 - 0.1 - W / 4 + 0.06, H * 0.45, 0.02, 0.02, 0.15, "#5B636B"));               // its pull
    }
    K.box(g, fx + 0.15, 0, -0.03, 0.3, W + 0.1, 0.03, "#C9CDD1");                                     // the ledge outside
    K.box(g, -fx - 0.15, 0, -0.03, 0.3, W + 0.1, 0.03, "#D7CCC8");                                     // the counter inside
    K.box(g, -fx - 0.12, 0, H + 0.08, 0.22, W + 0.05, 0.2, "#ECEFF1");                                // the air curtain
    K.box(g, -fx - 0.12, 0, H + 0.074, 0.06, W * 0.9, 0.008, "#78909C");                              // its air outlet
  } else {                                                                                         // the loop detector
    K.box(g, 0, 0, 0, D, W, H, "#ECEFF1");
    K.box(g, fx + 0.002, 0, H * 0.1, 0.004, W * 0.86, H * 0.8, "#DADFE3");
    K.box(g, fx + 0.004, 0, H * 0.5, 0.004, W * 0.4, H * 0.2, "#263238");
    ["#43A047", "#FBC02D", "#E53935"].forEach((c, i) => _dwpLed(K.box(g, fx + 0.007, -W * 0.12 + i * W * 0.12, H * 0.56, 0.003, 0.012, 0.012, c, {glow:1}), i, 0.006));      // v366: power, detect, fail
    [-1, 1].forEach(s => K.cyl(g, 0, s * W * 0.25, -0.02, 0.008, 0.02, "#2B2F33"));
  }
  return g;
}
function _dw3DtHb(K, D, W, H, clear){
  const g = new THREE.Group(), y = W / 2 - 0.08, post = 0.15;
  [-1, 1].forEach(s => {
    K.box(g, 0, s * y, -0.02, 0.4, 0.4, 0.02, "#B9B6AE");
    for(let i = 0; i < Math.ceil(H / 0.3); i++) K.box(g, 0, s * y, i * 0.3, post, post, Math.min(0.3, H - i * 0.3), i % 2 ? "#212121" : "#FBC02D");
  });
  K.box(g, 0, 0, H - 0.2, post, W, 0.2, "#FBC02D");                                                   // the beam
  const n0 = g.children.length;      // v366: the bar swings when something meets it
  [-1, 1].forEach(s => K.cyl(g, 0, s * W * 0.3, clear + 0.05, 0.006, H - 0.2 - clear - 0.05, "#9E9E9E"));   // the chains
  const nb = Math.ceil(W * 0.75 / 0.25);
  for(let i = 0; i < nb; i++) K.cyl(g, 0, -W * 0.375 + (i + 0.5) * W * 0.75 / nb, clear + 0.04, 0.04, W * 0.75 / nb, i % 2 ? "#212121" : "#FBC02D", "y");   // the swinging bar
  g.children.slice(n0).forEach(m => { if(m && m.userData) m.userData.mv = "hbar"; });
  K.box(g, D / 2 - 0.05, 0, H - 0.55, 0.01, 0.7, 0.32, "#FFEB3B");                                    // the "max height" plate
  K.box(g, D / 2 - 0.04, 0, H - 0.47, 0.004, 0.45, 0.14, "#212121");
  return g;
}
function _dw3DtBol(K, D, H){
  const g = new THREE.Group(), r = D / 2;
  K.cyl(g, 0, 0, 0, r, H - r * 0.5, "#FBC02D");
  K.sph(g, 0, 0, H - r * 0.5, r, "#FBC02D", "up");
  [0.62, 0.78].forEach(f => K.cyl(g, 0, 0, H * f, r + 0.002, 0.06, "#F5F5F5"));                       // reflective bands
  return g;
}
function _dw3DtModel(K, it){
  const S = dwMdSize(it); if(!S) return null;
  const D = S.D / 1000, W = S.W / 1000, H = S.H / 1000, o = S.o || {};
  switch(it.k){
    case "dt_lane": return _dw3DtLane(K, it);
    case "dt_loop": return _dw3DtLoop(K, it);
    case "dt_menu": case "dt_pre": return _dw3DtMenu(K, D, W, H, o.n || 1);
    case "dt_spk": return _dw3DtSpk(K, D, W, H, o);
    case "dt_ocd": return _dw3DtOcd(K, D, W, H);
    case "dt_hb": return _dw3DtHb(K, D, W, H, o.c || 2.3);
    case "dt_bol": return _dw3DtBol(K, D, H);
    default: return _dw3DtBox(K, D, W, H, it.k, o);
  }
}
// v342: a service window sits in its wall. Its symbol lies along the wall on the plan, but
// in 3D the model stood across it; and one drawn right was hidden inside the wall. Now it
// takes the wall's line and thickness, its ledge on the side that has no room.
function _dwtWinFit(it, d){
  const u = d && typeof dwUpm === "function" ? dwUpm(d) : 0; if(!u || typeof dwWallAt !== "function" || typeof _dwaPt !== "function") return null;
  const w = dwWallAt(d, Number(it.x) || 0, Number(it.y) || 0, 0.35 * u); if(!w) return null;
  const r = w.r, T = (r.L + r.R) / u, P = _dwaPt(r, w.t, (r.L - r.R) / 2), base = Math.atan2(r.nrm[1], r.nrm[0]) * 180 / Math.PI;
  const room = k => typeof dwRoomOfPt === "function" && !!dwRoomOfPt(d, P[0] + r.nrm[0] * k * (T / 2 + 0.4) * u, P[1] + r.nrm[1] * k * (T / 2 + 0.4) * u);
  const a = room(1), b = room(-1), own = (Number(it.a) || 0) + (dwMdSize(it).wall ? 90 : 0);
  const k = a !== b ? (a ? -1 : 1) : Math.cos((own - base) * Math.PI / 180) >= 0 ? 1 : -1;
  return {x:P[0], y:P[1], T, rot:base + (k < 0 ? 180 : 0)};
}
if(typeof dw3MdItem === "function"){
  const _dwtMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    if(!it || !/^dt_/.test(it.k) || typeof _dw3MdKit !== "function" || typeof THREE === "undefined") return _dwtMdItem(root, it, X, Y, mat);
    const S = dwMdSize(it); if(!S || S.sym) return _dwtMdItem(root, it, X, Y, mat);
    const K = _dw3MdKit(mat);
    let g = null, z = 0, fit = null;
    try{
      if(it.k === "dt_win") fit = _dwtWinFit(it, typeof _dw3 !== "undefined" && _dw3 ? _dw3.d : null);
      g = fit ? _dw3DtBox(K, Math.max(S.D / 1000, fit.T + 0.06), S.W / 1000, S.H / 1000, it.k, S.o || {}) : _dw3DtModel(K, it);
      if(S.wall || (S.custom && S.o.wall)) z = DW_DT_WALLZ[it.k] != null ? DW_DT_WALLZ[it.k] : 1.2;    // v342: a custom size still hangs on the wall
    }catch(e){ console.warn("dt 3d", e); g = null; }
    if(!g) return _dwtMdItem(root, it, X, Y, mat);
    const rot = fit ? fit.rot : (Number(it.a) || 0) + (it.k === "dt_win" && S.wall ? 90 : 0);
    g.position.set(X(fit ? fit.x : Number(it.x) || 0), Y(fit ? fit.y : Number(it.y) || 0), z); g.rotation.z = rot * Math.PI / 180;
    root.add(g);
    return true;
  };
}

// Answers when this file has loaded.
function _dwDtReady(){ return true; }
Object.assign(window, {DW_DT_KERB, dwDtLane, dwDtLoop, dwDtLaneHTML, dwDtBoq, dwDtChecks, dwDtCalcDefaults, dwDtCalc, dwDtCalcBody, dwDtCalcResult, dwDtCalcRows, _dwDtReady});
