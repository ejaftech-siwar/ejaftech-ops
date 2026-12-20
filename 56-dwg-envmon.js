// ════════════════════════════════════════════════════════════════════════════
//  56 · ENVIRONMENT MONITORING (v327)
//  A new system, "Environment monitoring", for data and telecom rooms:
//    • The monitoring unit (1U or 2U in the rack, or a small wall unit) and
//      sensor pods that add ports.
//    • Sensors: temperature + humidity on the rack's front door (the air
//      going in) or on the wall, the three-point rack temperature strip,
//      wireless sensors with their gateway, rack door sensors, airflow,
//      smoke for monitoring, the leak rope module, dry-contact inputs, the
//      beacon and sounder, the camera pod and the 4G / SMS modem.
//    • Intelligent rack PDUs (0U vertical, or 1U) that measure each outlet.
//    • Alarm limits on each temperature sensor (18–27 °C is the ASHRAE
//      recommended inlet range; 32 °C is the top of class A1's allowable
//      range), ports used against ports available, and an Excel sheet.
//    • 3D: real models drawn in code — in the nearest rack, on its doors or
//      on its roof, or on the wall when there is no rack near.
//  The leak sensing cable of the Leak Detection system now lies on the floor
//  in 3D (it used to run under the ceiling like other cables).
//  Sizes are typical of the makers' data sheets; the maker decides.
//  Hooks: dwMdHTML (34), dw3MdItem (34, 51), _dw3RtCabZ (47, 51),
//  dwArchSheets (30).
// ════════════════════════════════════════════════════════════════════════════

Object.assign(DW_SYS, {
  env:{lb:"Environment monitoring", c:"#7CB342", aci:83, layer:"ELV-ENVMON", asset:"Environment Monitoring", match:["environment", "environmental", "envmon", "netbotz"]}
});
DW_SYS_ORDER.push("env");

// ── Symbols ────────────────────────────────────────────────────────────────
const _dweBox = (t, h) => [_dwR(-1, -0.6, 1, 0.6, 1), ["t", t, 0, 0, h || 0.45]];
const _dweCir = (t, h) => [["c", 0, 0, 0.75, 1], ["t", t, 0, 0, h || 0.55]];
Object.assign(DW_KINDS, {
  env_mon: {sys:"env", lb:"Environment monitoring unit", pre:"EMU",
    g:[_dwR(-1, -0.6, 1, 0.6, 2), ["t", "EMU", 0, 0, 0.42, "w"]]},
  env_pod: {sys:"env", lb:"Sensor pod (more sensor ports)", pre:"SPD", g:_dweBox("POD", 0.42)},
  env_th:  {sys:"env", lb:"Temperature + humidity sensor", pre:"TH", g:_dweCir("T/H", 0.45)},
  env_t3:  {sys:"env", lb:"Rack temperature strip (top, middle, bottom)", pre:"T3",
    g:[_dwR(-0.3, -1, 0.3, 1, 1), ["c", 0, -0.65, 0.2, 2], ["c", 0, 0, 0.2, 2], ["c", 0, 0.65, 0.2, 2]]},
  env_wth: {sys:"env", lb:"Wireless temperature + humidity sensor", pre:"WTH",
    g:[["c", 0, 0, 0.75, 1], ["t", "T/H", 0, 0.1, 0.4], ["a", 0, -0.45, 0.3, 225, 315], ["a", 0, -0.45, 0.5, 235, 305]]},
  env_wgw: {sys:"env", lb:"Wireless sensor gateway", pre:"WGW",
    g:[_dwR(-0.8, -0.5, 0.8, 0.6, 1), ["l", 0.5, -0.5, 0.5, -1.05], ["c", 0.5, -1.1, 0.08, 2], ["t", "GW", 0, 0.05, 0.4]]},
  env_door:{sys:"env", lb:"Rack door sensor", pre:"RDS",
    g:[_dwR(-0.9, -0.25, -0.1, 0.25, 1), _dwR(0.1, -0.25, 0.9, 0.25, 2)]},
  env_smk: {sys:"env", lb:"Smoke sensor (monitoring)", pre:"SMK",
    g:[["c", 0, 0, 0.75, 1], ["c", 0, 0, 0.32, 3], ["t", "S", 0, 0, 0.42]]},
  env_air: {sys:"env", lb:"Airflow sensor", pre:"AF",
    g:[["c", 0, 0, 0.75, 1], ["l", -0.5, 0, 0.45, 0], ["p", [0.45, -0.2, 0.7, 0, 0.45, 0.2], 1, 2]]},
  env_lkm: {sys:"env", lb:"Leak rope sensor module", pre:"LRM",
    g:[_dwR(-0.8, -0.55, 0.8, 0.55, 1), ["p", [0, -0.4, 0.25, 0.05, 0, 0.35, -0.25, 0.05], 1, 2]]},
  env_dry: {sys:"env", lb:"Dry-contact input / output module", pre:"DIO", g:_dweBox("I/O", 0.45)},
  env_bcn: {sys:"env", lb:"Alarm beacon + sounder", pre:"ABS",
    g:[["c", 0, 0, 0.6, 2], ["l", 0.75, 0, 1, 0], ["l", -0.75, 0, -1, 0], ["l", 0, -0.75, 0, -1], ["l", 0.53, -0.53, 0.72, -0.72], ["l", -0.53, -0.53, -0.72, -0.72]]},
  env_cam: {sys:"env", lb:"Camera pod (monitoring)", pre:"CPD",
    g:[_dwR(-0.6, -0.55, 0.6, 0.55, 1), ["c", 0, 0, 0.3, 2]]},
  env_gsm: {sys:"env", lb:"4G / SMS alarm modem", pre:"GSM",
    g:[_dwR(-0.8, -0.5, 0.8, 0.6, 1), ["l", -0.5, -0.5, -0.5, -1.05], ["t", "4G", 0.1, 0.05, 0.42]]},
  env_rpdu:{sys:"env", lb:"Intelligent rack PDU (metered per outlet)", pre:"PDU",
    g:[_dwR(-0.25, -1.1, 0.25, 1.1, 1), ["c", 0, -0.7, 0.1, 2], ["c", 0, -0.35, 0.1, 2], ["c", 0, 0, 0.1, 2], ["c", 0, 0.35, 0.1, 2], ["c", 0, 0.7, 0.1, 2]]}
});
["env_t3", "env_door", "env_smk", "env_air", "env_lkm", "env_dry", "env_bcn", "env_th"].forEach(k => DW_NO_IP.add(k));

// ── Sizes: all of them are drawn as symbols; n = sensor ports, u = rack units
Object.assign(DW_MODEL, {
  env_mon: {st:"env", def:"r1", ops:[
    {id:"r1", lb:"1U rack unit: 6 sensor ports, 4 dry contacts, 2 relays, network (PoE)", W:483, D:300, H:44, kg:3.2, n:6, u:1, wall:1},
    {id:"r2", lb:"2U rack unit: 12 sensor ports, camera, 4 dry contacts, 2 relays",   W:483, D:350, H:88, kg:5.5, n:12, u:2, wall:1},
    {id:"w4", lb:"Compact wall unit: 4 sensor ports, 2 dry contacts, 1 relay",          W:200, D:45,  H:150, kg:0.8, n:4, wall:1}]},
  env_pod: {st:"env", def:"p1", ops:[
    {id:"p1", lb:"1U rack, 6 more sensor ports", W:483, D:200, H:44,  kg:1.8, n:6, u:1, wall:1},
    {id:"pw", lb:"Small, on the wall or the rack's side, 6 more sensor ports", W:170, D:40, H:110, kg:0.4, n:6, wall:1}]},
  env_th:  {st:"env", def:"th", ops:[
    {id:"th", lb:"Temperature + humidity, on the rack's front door", W:60, D:25, H:90, kg:0.1, wall:1, rack:1},
    {id:"tw", lb:"Temperature + humidity, on the wall",              W:80, D:30, H:80, kg:0.1, wall:1},
    {id:"t",  lb:"Temperature only, on the rack's front door",       W:40, D:20, H:60, kg:0.05, wall:1, rack:1, tOnly:1}]},
  env_t3:  {st:"env", def:"s3", ops:[
    {id:"s3", lb:"3 sensors on one cable, 2 m, on the rack's front door", W:40, D:20, H:1800, kg:0.2, wall:1, rack:1, tOnly:1}]},
  env_wth: {st:"env", def:"w", ops:[
    {id:"w", lb:"Battery, about 5 years; on the rack door or the wall", W:50, D:22, H:80, kg:0.08, wall:1, rack:1}]},
  env_wgw: {st:"env", def:"g", ops:[
    {id:"g", lb:"Up to 25 wireless sensors, network (PoE)", W:120, D:35, H:120, kg:0.3, wall:1}]},
  env_door:{st:"env", def:"f", ops:[
    {id:"f", lb:"Magnetic switch, the rack's front door", W:40, D:15, H:70, kg:0.05, wall:1, rack:1},
    {id:"b", lb:"Magnetic switch, the rack's rear door",  W:40, D:15, H:70, kg:0.05, wall:1, rack:1, rear:1}]},
  env_smk: {st:"env", def:"s", ops:[
    {id:"s", lb:"Photoelectric smoke sensor, on the ceiling (monitoring, not fire alarm)", W:100, D:100, H:50, kg:0.15, wall:1}]},
  env_air: {st:"env", def:"a", ops:[
    {id:"a", lb:"On the rack's rear door, at the top (hot air out)", W:40, D:40, H:80, kg:0.05, wall:1, rack:1, rear:1}]},
  env_lkm: {st:"env", def:"l", ops:[
    {id:"l", lb:"Rope module, up to 15 m of leak rope", W:80, D:30, H:60, kg:0.1, wall:1}]},
  env_dry: {st:"env", def:"d", ops:[
    {id:"d", lb:"4 inputs, 1 output (UPS, air conditioner, generator alarms)", W:100, D:40, H:80, kg:0.15, wall:1}]},
  env_bcn: {st:"env", def:"b", ops:[
    {id:"b", lb:"Red beacon with sounder, on the rack's roof", W:80, D:80, H:150, kg:0.3, wall:1, rack:1, top:1}]},
  env_cam: {st:"env", def:"c", ops:[
    {id:"c", lb:"Camera pod with motion detection", W:90, D:70, H:110, kg:0.25, wall:1}]},
  env_gsm: {st:"env", def:"g", ops:[
    {id:"g", lb:"4G modem: SMS alarms, with antenna", W:110, D:30, H:140, kg:0.3, wall:1}]},
  env_rpdu:{st:"env", def:"v3", ops:[
    {id:"v3", lb:"0U, three-phase 32 A, 36 × C13 + 6 × C19, 1778 mm", W:56,  D:52,  H:1778, kg:7.5, wall:1, n:42},
    {id:"v1", lb:"0U, single-phase 32 A, 20 × C13 + 4 × C19, 1638 mm", W:56, D:52,  H:1638, kg:6.5, wall:1, n:24},
    {id:"h1", lb:"1U, single-phase 16 A, 8 × C13",                      W:483, D:200, H:44,  kg:3,   wall:1, n:8, u:1}]}
});
// Kinds that take one sensor port; the wireless ones go to the gateway.
const DW_ENV_PORT = new Set(["env_th", "env_t3", "env_door", "env_smk", "env_air", "env_lkm", "env_dry"]);
// Wall heights (m, the middle) when not on a rack.
const DW_ENV_WALLZ = {env_mon:1.6, env_pod:1.6, env_th:1.6, env_t3:1.2, env_wth:1.6, env_wgw:2.2, env_door:1.9, env_air:2.0, env_lkm:0.3, env_dry:1.5, env_bcn:2.3, env_cam:2.4, env_gsm:1.8, env_rpdu:1.2};

if(typeof DW_CB_BYSYS !== "undefined") DW_CB_BYSYS.env = ["cat6", "leak", "rs485", "alm4", "alm6", "pwr15", "pw4", "e16"].filter(k => DW_CABLES[k]);
DW_CABLE_BY_SYS.env = "cat6";

// ════════════════════════════════════════════════════════════════════════════
//  Alarm limits and ports
// ════════════════════════════════════════════════════════════════════════════
function _dweN(v, def, lo, hi){ let x = Number(v); if(!(isFinite(x)) || v === "" || v == null) x = def; return Math.min(hi, Math.max(lo, x)); }
// A sensor's alarm limits (°C and % RH).
function dwEnvLim(it){
  const p = (it && it.p) || {}, S = dwMdSize(it), tOnly = !!(S && S.o && S.o.tOnly);
  const L = {lo:_dweN(p.tl, 18, -20, 60), hi:_dweN(p.th, 27, -20, 80), cr:_dweN(p.tc, 32, -20, 90), tOnly};
  if(!tOnly){ L.hlo = _dweN(p.hl, 20, 0, 100); L.hhi = _dweN(p.hh, 60, 0, 100); }
  L.ok = L.lo < L.hi && L.hi < L.cr && (tOnly || L.hlo < L.hhi);
  return L;
}
// Ports: sensors that need one, against what the units and pods offer.
function dwEnvPorts(d){
  const I = (d && d.items) || [];
  const have = I.filter(it => it.k === "env_mon" || it.k === "env_pod").reduce((s, it) => s + ((((dwMdSize(it) || {}).o || {}).n) || 0), 0)   /* v339: precedence */;
  const need = I.filter(it => DW_ENV_PORT.has(it.k)).length;
  const wl = I.filter(it => it.k === "env_wth").length, gw = I.filter(it => it.k === "env_wgw").length;
  return {have, need, wl, gw, wlHave:gw * 25, ok:need <= have && (wl === 0 || wl <= gw * 25)};
}

// ── Properties ──────────────────────────────────────────────────────────────
function _dweNum(fl, lb, v, ph){
  const ed = _dwE && _dwE.canEdit;
  return _dwFld(lb, `<input type="number" inputmode="decimal" step="any" value="${_dwEsc(v == null ? "" : v)}" placeholder="${_dwEsc(ph)}" ${ed ? `onchange="dwSetP(${jsArg(fl)},this.value,1,1)"` : "disabled"}>`);
}
function dwEnvHTML(it){
  const p = it.p || {}, d = _dwE && _dwE.d;
  let x = "";
  if(it.k === "env_th" || it.k === "env_t3" || it.k === "env_wth"){
    const L = dwEnvLim(it);
    x += `<div class="dw-sh">Alarm limits</div><div class="dw-grid2">${_dweNum("p.tl", "Too cold below (°C)", p.tl, 18)}${_dweNum("p.th", "Warning above (°C)", p.th, 27)}
      ${_dweNum("p.tc", "Critical above (°C)", p.tc, 32)}${L.tOnly ? "" : _dweNum("p.hl", "Too dry below (% RH)", p.hl, 20) + _dweNum("p.hh", "Too damp above (% RH)", p.hh, 60)}</div>
      ${L.ok ? "" : `<div class="dw-warn">The limits are out of order: too cold &lt; warning &lt; critical${L.tOnly ? "" : ", and too dry &lt; too damp"}.</div>`}
      <div class="dw-note">18–27 °C is the ASHRAE recommended range for the air going into the equipment; 32 °C is the top of its allowable range for class A1. Measure the air going in, at the front of the racks.</div>`;
  }
  if((it.k === "env_mon" || it.k === "env_pod" || DW_ENV_PORT.has(it.k) || it.k === "env_wth" || it.k === "env_wgw") && d){
    const P = dwEnvPorts(d);
    x += `<div class="dw-kv"><div><span>Sensor ports on this drawing</span><b>${P.need} used of ${P.have}</b></div>${P.wl || P.gw ? `<div><span>Wireless sensors</span><b>${P.wl} of ${P.wlHave}</b></div>` : ""}</div>`;
    if(P.need > P.have) x += `<div class="dw-warn">More sensors than ports: add a sensor pod or a larger unit.</div>`;
    if(P.wl > P.wlHave) x += `<div class="dw-warn">${P.gw ? "More wireless sensors than the gateways take" : "Wireless sensors need a gateway"}.</div>`;
  }
  const tip = {
    env_mon:"In the rack, on the network; it sends e-mail, SNMP traps and (with the modem) SMS when a limit is passed.",
    env_th:"On the front door of the hottest racks, about two thirds up, where the cold air goes in.",
    env_t3:"Top, middle and bottom of the rack's front: the top one usually runs warmest.",
    env_door:"One on each door that matters; each opening is logged, with the camera pod if there is one.",
    env_smk:"For early warning to the monitoring system only: it does not replace the fire alarm detectors.",
    env_lkm:"Run the leak rope on the floor around the air conditioners and under the raised floor; draw it as a Water leak sensing cable.",
    env_dry:"Takes the alarm contacts of the UPS, the air conditioners and the generator.",
    env_rpdu:"One on each power feed (A and B) at the back of the rack; it measures each outlet and can switch it."
  }[it.k];
  return x + (tip ? `<div class="dw-note">${tip}</div>` : "");
}
if(typeof dwMdHTML === "function"){
  const _dweMdHTML = dwMdHTML;
  dwMdHTML = function(it){
    const h = _dweMdHTML(it);
    if(!it || !/^env_/.test(it.k) || !h) return h;
    return h.replace(/<\/div>\s*$/, `${dwEnvHTML(it)}</div>`);
  };
}

// ── Excel sheet ─────────────────────────────────────────────────────────────
if(typeof dwArchSheets === "function"){
  const _dweSheets = dwArchSheets;
  dwArchSheets = function(d, sheet){
    _dweSheets.apply(this, arguments);
    try{
      const I = (d.items || []).filter(it => /^env_/.test(it.k));
      if(!I.length) return;
      const rows = I.map(it => {
        const S = dwMdSize(it), K = DW_KINDS[it.k] || {}, lim = /^env_(th|t3|wth)$/.test(it.k) ? dwEnvLim(it) : null;
        return [it.tag || "", K.lb || it.k, S && S.o ? S.o.lb : "", DW_ENV_PORT.has(it.k) ? "1 sensor port" : it.k === "env_wth" ? "wireless" : "",
          lim ? `${lim.lo} / ${lim.hi} / ${lim.cr}` : "", lim && !lim.tOnly ? `${lim.hlo} / ${lim.hhi}` : ""];
      });
      const P = dwEnvPorts(d);
      rows.push(["Ports", "", "", `${P.need} used of ${P.have}${P.wl ? `; ${P.wl} wireless of ${P.wlHave}` : ""}`, P.ok ? "OK" : "check", ""]);
      sheet("Environment monitoring", "Environment monitoring (alarm limits: too cold / warning / critical °C; too dry / too damp % RH)",
        ["Tag", "Device", "Type", "Connects to", "Temperature limits (°C)", "Humidity limits (% RH)"], rows);
    }catch(e){ console.warn("env sheet", e); }
  };
}

// ════════════════════════════════════════════════════════════════════════════
//  3D — x = depth (the front at +x), y = width, z up.
// ════════════════════════════════════════════════════════════════════════════
const _DWE_LED = {glow:1};
// A rack unit: the monitoring unit, a pod or a 1U PDU. Its bottom at 0, its
// front at +x.
function _dw3EnvRackUnit(K, k, D, W, H, o){
  const g = new THREE.Group(), fx = D / 2, n = o.n || 6;
  K.box(g, 0, 0, 0, D, W, H, "#23282E");
  K.box(g, fx + 0.002, 0, 0, 0.004, W + 0.035, H, "#1A1E23");                                       // front panel and ears
  if(k === "env_rpdu"){
    for(let i = 0; i < n; i++) K.box(g, fx + 0.005, -W * 0.4 + (i + 0.5) * W * 0.8 / n, H * 0.25, 0.004, W * 0.06, H * 0.5, "#0B0D10");
    K.box(g, fx + 0.005, W * 0.45, H * 0.3, 0.003, 0.03, H * 0.4, "#5FC3F2", _DWE_LED);
    return g;
  }
  for(let i = 0; i < n; i++) K.box(g, fx + 0.005, -W * 0.38 + (i + 0.5) * (W * 0.45 / n), H * 0.3, 0.003, 0.012, H * 0.35, "#0B0D10");   // the sensor ports
  K.box(g, fx + 0.005, W * 0.12, H * 0.3, 0.003, 0.05, H * 0.35, "#2E7D32");                         // dry contacts and relays
  K.box(g, fx + 0.005, W * 0.24, H * 0.3, 0.003, 0.016, H * 0.4, "#0B0D10");                         // the network port
  if(k === "env_mon"){
    K.box(g, fx + 0.005, W * 0.36, H * 0.25, 0.003, W * 0.12, H * 0.5, "#16202A");                   // the status window
    ["#43A047", "#43A047", "#FBC02D"].forEach((c, i) => K.box(g, fx + 0.007, W * 0.32 + i * 0.02, H * 0.5, 0.002, 0.008, 0.008, c, _DWE_LED));
  } else K.box(g, fx + 0.006, W * 0.38, H * 0.5, 0.002, 0.008, 0.008, "#43A047", _DWE_LED);
  return g;
}
// A small device, its middle at 0 and its back at -D/2 (on a wall or a door).
function _dw3EnvSmall(K, k, D, W, H){
  const g = new THREE.Group(), fx = D / 2, z0 = -H / 2, wh = "#F2F2EE";
  switch(k){
    case "env_th": case "env_wth":
      K.box(g, 0, 0, z0, D, W, H, wh);
      K.slats(g, fx + 0.001, 0, z0 + H * 0.15, "x", W * 0.7, H * 0.45, 5, "#BDBDB8", 0.004);           // the vents
      K.box(g, fx + 0.002, 0, z0 + H * 0.75, 0.003, 0.008, 0.008, "#43A047", _DWE_LED);
      if(k === "env_wth") K.box(g, fx + 0.002, W * 0.25, z0 + H * 0.75, 0.003, 0.008, 0.008, "#1E88E5", _DWE_LED);
      else K.cyl(g, 0, 0, z0 - 0.03, 0.003, 0.03, "#2B2F33");                                         // its lead
      break;
    case "env_door":
      K.box(g, 0, -0.012, z0, D, 0.016, H, wh); K.box(g, 0, 0.012, z0, D, 0.016, H * 0.8, "#D7D7D2");     // the switch and its magnet
      K.cyl(g, 0, -0.012, z0 - 0.04, 0.0025, 0.04, "#2B2F33"); break;                                // its lead
    case "env_air":
      K.box(g, 0, 0, z0, D, W, H, "#ECEFF1"); K.cyl(g, fx + 0.004, 0, z0 + H * 0.65, 0.012, 0.01, "#37474F", "x");   // the sensing head
      K.box(g, fx + 0.002, 0, z0 + H * 0.2, 0.003, 0.008, 0.008, "#43A047", _DWE_LED); break;
    case "env_smk":
      K.cyl(g, 0, 0, -0.02, 0.05, 0.02, wh); K.cyl(g, 0, 0, -0.045, 0.042, 0.03, wh);
      K.sph(g, 0.03, 0, -0.04, 0.004, "#E53935", "", _DWE_LED); break;
    case "env_lkm": case "env_dry":
      K.box(g, 0, 0, z0, D, W, H, k === "env_lkm" ? "#E3F2FD" : wh);
      K.box(g, fx + 0.002, 0, z0 + H * 0.15, 0.003, W * 0.7, H * 0.18, "#2E7D32");                     // the terminals
      K.box(g, fx + 0.002, -W * 0.3, z0 + H * 0.75, 0.003, 0.008, 0.008, k === "env_lkm" ? "#1E88E5" : "#43A047", _DWE_LED);
      break;
    case "env_bcn":
      K.cyl(g, 0, 0, 0, 0.04, 0.05, "#37474F");                                                       // the sounder base
      K.cyl(g, 0, 0, 0.05, 0.035, 0.07, "#E53935", null, {op:0.8, glow:1});
      K.sph(g, 0, 0, 0.12, 0.035, "#E53935", "up", {op:0.8, glow:1}); break;
    case "env_cam":
      K.box(g, -fx + 0.01, 0, z0 + H * 0.3, 0.02, 0.05, 0.05, "#B0B6BC");
      K.box(g, 0.005, 0, z0 + H * 0.2, D - 0.02, W, H * 0.7, wh);
      K.cyl(g, fx, 0, z0 + H * 0.55, 0.018, 0.012, "#0B0C0E", "x");
      K.box(g, fx, W * 0.3, z0 + H * 0.75, 0.003, 0.006, 0.006, "#E53935", _DWE_LED); break;
    case "env_wgw": case "env_gsm":
      K.box(g, 0, 0, z0, D, W, H, k === "env_gsm" ? "#2B2F33" : wh);
      ["#43A047", "#1E88E5", "#FBC02D"].forEach((c, i) => K.box(g, fx + 0.002, -W * 0.25 + i * W * 0.2, z0 + H * 0.7, 0.003, 0.008, 0.008, c, _DWE_LED));
      K.cyl(g, 0, W * 0.32, z0 + H, 0.006, k === "env_gsm" ? 0.16 : 0.12, "#212121"); break;            // the antenna
    case "env_t3": {
      K.cyl(g, 0, 0, z0, 0.0025, H, "#2B2F33");                                                       // the cable down the door
      [0.05, 0.5, 0.95].forEach(f => K.box(g, 0.004, 0, z0 + H * f - 0.03, 0.016, 0.03, 0.06, wh));
      break;
    }
    default:                                                                                       // a wall unit or a pod
      K.box(g, 0, 0, z0, D, W, H, "#ECEFF1");
      for(let i = 0; i < 4; i++) K.box(g, fx + 0.002, -W * 0.3 + i * W * 0.15, z0 + H * 0.25, 0.003, 0.014, 0.014, "#0B0D10");
      K.box(g, fx + 0.002, W * 0.3, z0 + H * 0.7, 0.003, 0.008, 0.008, "#43A047", _DWE_LED);
  }
  return g;
}
// A vertical 0U PDU: outlets down its face.
function _dw3EnvPdu0U(K, H, n){
  const g = new THREE.Group(), W = 0.056, D = 0.052;
  K.box(g, 0, 0, 0, D, W, H, "#1E2328");
  for(let i = 0; i < n; i++) K.box(g, D / 2 + 0.002, 0, 0.12 + i * (H - 0.3) / n, 0.004, W * 0.6, 0.022, i % 7 === 6 ? "#B71C1C" : "#0B0D10");
  K.box(g, D / 2 + 0.002, 0, H - 0.14, 0.004, W * 0.75, 0.05, "#5FC3F2", _DWE_LED);                    // the meter display
  K.cyl(g, 0, 0, -0.25, 0.012, 0.25, "#212121");                                                     // the input lead
  return g;
}
// The rack this device belongs to, and where it is on it.
function _dw3EnvRack(it, d){ return typeof _dw3pRackFor === "function" ? _dw3pRackFor(it, d) : null; }
function _dw3EnvOnRack(root, g, rack, d, X, Y, lx, ly, lz){
  const p = rack.p || {}, a = (Number(rack.a) || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const lift = typeof dw3pLift === "function" ? dw3pLift(rack, d) : 0;
  g.position.set(X(Number(rack.x) || 0) + ca * lx - sa * ly, Y(Number(rack.y) || 0) + sa * lx + ca * ly, lz + lift);
  g.rotation.z = a + (lx < 0 ? Math.PI : 0);
  root.add(g);
  return true;
}
const _dw3EnvSlots = new WeakMap();
function dw3EnvPlace(root, it, d, X, Y, K){
  const S = dwMdSize(it); if(!S) return false;
  const o = S.o || {}, D = S.D / 1000, W = S.W / 1000, H = S.H / 1000;
  const rack = _dw3EnvRack(it, d);
  if(rack){
    const p = rack.p || {}, rw = (Number(p.w) || 600) / 1000, dp = (Number(p.d) || 1000) / 1000, U = Number(p.u) || 42, rh = U * 0.0445 + 0.2;
    if(o.u && typeof _dw3pFreeU === "function"){                                                   // in the rack
      let m = (typeof _dw3pSlots !== "undefined" ? _dw3pSlots : _dw3EnvSlots).get(root);
      if(!m){ m = {}; (typeof _dw3pSlots !== "undefined" ? _dw3pSlots : _dw3EnvSlots).set(root, m); }
      const used = m[rack.id] || (m[rack.id] = []);
      const u0 = _dw3pFreeU(rack, used, o.u);
      if(u0){
        for(let i = u0; i < u0 + o.u; i++) used.push(i);
        const DD = Math.max(0.15, Math.min(dp - 0.18, D));
        const g = _dw3EnvRackUnit(K, it.k, DD, Math.min(0.44, rw - 0.12), o.u * 0.0445 - 0.002, o);
        return _dw3EnvOnRack(root, g, rack, d, X, Y, dp / 2 - 0.08 - DD / 2, 0, 0.1 + 0.08 + (u0 - 1) * 0.0445);
      }
    } else if(it.k === "env_rpdu"){                                                                // at the back, on the side
      const m = (_dw3EnvSlots.get(root) || (_dw3EnvSlots.set(root, {}), _dw3EnvSlots.get(root)));
      const k = "pdu" + rack.id, i = m[k] = (m[k] || 0) + 1, side = i % 2 ? 1 : -1;
      const g = _dw3EnvPdu0U(K, Math.min(H, rh - 0.25), o.n || 36);
      return _dw3EnvOnRack(root, g, rack, d, X, Y, -dp / 2 + 0.07, side * (rw / 2 - 0.06), 0.15);
    } else if(o.rack || o.top){
      const g = _dw3EnvSmall(K, it.k, D, W, H);
      if(o.top) return _dw3EnvOnRack(root, g, rack, d, X, Y, -dp * 0.15, rw * 0.25, rh);
      const lz = it.k === "env_t3" ? 0.25 + H / 2 : it.k === "env_door" ? rh - 0.15 : it.k === "env_air" ? rh - 0.25 : Math.max(0.3, rh * 0.66);
      return _dw3EnvOnRack(root, g, rack, d, X, Y, o.rear ? -(dp / 2 + 0.02 + D / 2) : dp / 2 + 0.02 + D / 2, 0, lz);
    }
  }
  // no rack near: on the wall, or the ceiling for the smoke sensor
  const x = Number(it.x) || 0, y = Number(it.y) || 0;
  let g, z;
  if(it.k === "env_smk"){ g = _dw3EnvSmall(K, it.k, D, W, H); z = typeof dw3pCeil === "function" ? dw3pCeil(d, x, y) : 3; }
  else if(it.k === "env_rpdu" && !o.u){ g = _dw3EnvPdu0U(K, H, o.n || 36); z = 0.3; }
  else if(o.u){ g = _dw3EnvRackUnit(K, it.k, 0.3, 0.44, o.u * 0.0445 - 0.002, o); K.box(g, -0.02, 0, -0.012, 0.36, 0.48, 0.012, "#9AA1A8"); z = 1.5; }
  else { g = _dw3EnvSmall(K, it.k, D, W, H); z = it.k === "env_bcn" ? 2.2 : DW_ENV_WALLZ[it.k] != null ? DW_ENV_WALLZ[it.k] : 1.6; }
  g.position.set(X(x), Y(y), z); g.rotation.z = (Number(it.a) || 0) * Math.PI / 180;
  root.add(g);
  return true;
}
if(typeof dw3MdItem === "function"){
  const _dweMdItem = dw3MdItem;
  dw3MdItem = function(root, it, X, Y, mat){
    if(!it || !/^env_/.test(it.k) || typeof _dw3MdKit !== "function" || typeof THREE === "undefined") return _dweMdItem(root, it, X, Y, mat);
    const S3 = typeof _dw3 !== "undefined" ? _dw3 : null, d = S3 && S3.d; if(!d) return _dweMdItem(root, it, X, Y, mat);
    const S = dwMdSize(it); if(!S || S.sym) return _dweMdItem(root, it, X, Y, mat);
    try{ if(dw3EnvPlace(root, it, d, X, Y, _dw3MdKit(mat))) return true; }catch(e){ console.warn("env 3d", e); }
    return _dweMdItem(root, it, X, Y, mat);
  };
}

// ── Cables on the floor: the leak sensing cable and the loop lead-in ────────
if(typeof _dw3RtCabZ === "function"){
  const _dweCabZ = _dw3RtCabZ;
  _dw3RtCabZ = function(c, T, trays, items, idx, ceilOf){
    const z = Number(c && c.z), typed = c && c.z != null && c.z !== "" && isFinite(z) && z !== 0;
    if(c && !typed && !(c.tr && c.tr.length) && (c.t === "leak" || c.t === "dtlp")){
      const p = c.pts || [], S3 = typeof _dw3 !== "undefined" ? _dw3 : null;
      const v = S3 && S3.d && typeof dw3pVoid === "function" && c.t === "leak" ? dw3pVoid(S3.d, p[0], p[1]) : 0;
      return v > 0 ? 0.02 : c.t === "dtlp" ? 0.012 : 0.02;          // under a raised floor it lies on the slab too
    }
    return _dweCabZ(c, T, trays, items, idx, ceilOf);
  };
}

// Answers when the whole Drawings part, up to this file, has loaded.
function _dwEnvReady(){ return true; }
Object.assign(window, {DW_ENV_PORT, dwEnvLim, dwEnvPorts, dwEnvHTML, dw3EnvPlace, _dwEnvReady});
