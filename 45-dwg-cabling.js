// ════════════════════════════════════════════════════════════════════════════
//  45 · CABLES BY SYSTEM, FIBRE, ACCESSORIES, CHECKS AND FTTH (v313)
//  Each system offers its own cables while drawing (all of them stay a tap
//  away). Fibre carries its cores (1 = simplex, 2 = duplex, up to 144), its
//  connectors (SC, LC, FC, ST, MPO) and polish (UPC blue, APC green).
//  Accessories are counted for every link from what sits at each end —
//  RJ45 plugs and boots, keystone jacks and faceplates, patch panels and
//  cords, pigtails, adapters, splice sleeves and trays, termination boxes,
//  surge protectors, glands and lugs — and every count can be changed or an
//  item added by hand. Models and names live in each drawing (d.cat), not in
//  the database. While drawing, warnings (never a block) for copper over
//  90 m (TIA-568.2-D / ISO/IEC 11801), fibre loss over the link's budget,
//  voltage drop (IEC 60364-5-52) and a cable that does not suit the device.
//  FTTH: OLT, PLC splitters, ODF, FDB, FAT, closures, ATB, ONT, and the PON
//  loss budget from each OLT to each ONT against class B+ / C+ (ITU-T G.984)
//  and N1 / N2 / E1 (ITU-T G.9807.1). A core-by-core fibre schedule (TIA-598
//  colours) numbers the ports at each end, from the poles to the ODF.
//  Everything is optional: a drawing saved before v313 looks and counts as
//  it did, plus the new accessory lines in its bill of quantities.
// ════════════════════════════════════════════════════════════════════════════

// ── FTTH system and symbols ─────────────────────────────────────────────────
Object.assign(DW_SYS, {
  ftth:{lb:"FTTH / PON", c:"#CC7733", aci:32, layer:"ELV-FTTH", asset:"Network", match:["ftth", "gpon", "xgs-pon", "fttx"]}
});
DW_SYS_ORDER.push("ftth");
Object.assign(DW_KINDS, {
  ftth_olt:{sys:"ftth", lb:"OLT (optical line terminal)", pre:"OLT",
    g:[_dwR(-1, -0.55, 1, 0.55, 2), ["t", "OLT", 0, 0, 0.42, "w"]]},
  ftth_odf:{sys:"ftth", lb:"ODF / fibre frame", pre:"ODF",
    g:[_dwR(-0.95, -0.55, 0.95, 0.55, 1), ["l", -0.95, -0.2, 0.95, -0.2], ["t", "ODF", 0, 0.18, 0.36]]},
  ftth_spl:{sys:"ftth", lb:"PLC splitter", pre:"SPL", na:1,
    g:[["p", [-0.85, 0, 0.75, -0.75, 0.75, 0.75], 1, 1], ["l", -1, 0, -0.85, 0], ["t", "S", 0.12, 0, 0.5]]},
  ftth_fdb:{sys:"ftth", lb:"Fibre distribution box (FDB)", pre:"FDB",
    g:[_dwR(-0.95, -0.7, 0.95, 0.7, 1), ["t", "FDB", 0, 0, 0.4]]},
  ftth_fat:{sys:"ftth", lb:"Fibre access terminal (FAT)", pre:"FAT",
    g:[_dwR(-0.85, -0.6, 0.85, 0.6, 3), ["t", "FAT", 0, 0, 0.4]]},
  ftth_clo:{sys:"ftth", lb:"Splice closure (joint)", pre:"JC", na:1,
    g:[["p", [-0.95, -0.45, -0.55, -0.75, 0.55, -0.75, 0.95, -0.45, 0.95, 0.45, 0.55, 0.75, -0.55, 0.75, -0.95, 0.45], 1, 1], ["t", "JC", 0, 0, 0.42]]},
  ftth_atb:{sys:"ftth", lb:"Fibre outlet (ATB)", pre:"ATB", na:1,
    g:[_dwR(-0.7, -0.7, 0.7, 0.7, 1), ["c", 0, 0, 0.3, 2]]},
  ftth_ont:{sys:"ftth", lb:"ONT / ONU", pre:"ONT",
    g:[_dwR(-0.9, -0.55, 0.9, 0.55, 3), ["t", "ONT", 0, 0, 0.4]]}
});
["ftth_odf", "ftth_spl", "ftth_fdb", "ftth_fat", "ftth_clo", "ftth_atb"].forEach(k => DW_NO_IP.add(k));
DW_CABLE_BY_SYS.ftth = "fdrop";

// ── Cable types ─────────────────────────────────────────────────────────────
// fib: {m: fibre type, con: construction} · cu: copper category · fr: fire
// resistance in minutes (1 = rated, class not stated) · od: outside Ø (mm)
Object.assign(DW_CABLES, {
  c5e:   {lb:"Cat5e U/UTP",                          c:"#42A5F5", dash:null,       od:5.2, cu:"5e"},
  c5ef:  {lb:"Cat5e F/UTP",                          c:"#1E88E5", dash:[3, 1],     od:6,   cu:"5e", sh:1},
  c6f:   {lb:"Cat6 F/UTP",                           c:"#1565C0", dash:[3, 1],     od:6.5, cu:"6",  sh:1},
  c6au:  {lb:"Cat6A U/UTP",                          c:"#0D47A1", dash:null,       od:7.5, cu:"6A"},
  c6ao:  {lb:"Cat6A outdoor (gel-filled, PE)",       c:"#1A237E", dash:[5, 1.2],   od:8.5, cu:"6A", sh:1, out:1},
  c7:    {lb:"Cat7 S/FTP (ISO/IEC 11801 Class F)",   c:"#311B92", dash:[3, 1, 1, 1], od:8, cu:"7",  sh:1},
  // v353: the rest of the family. Diameters from makers' sheets: Cat6A U/FTP 7.6 (Draka UC500), S/FTP 7.0 to 7.6 (R&M), Cat7 outdoor 7.7, 9.6 for the
  // ground (Lapp), Cat7A 7.8 to 8.7 (Nexans, Telegärtner), Cat8.2 8.2 to 9.3 (Datwyler, Draka), Cat6 SWA 10.5 to 15 (Eland, FS Cables)
  c5o:   {lb:"Cat5e outdoor (PE)",                   c:"#5C6BC0", dash:[5, 1.2],   od:6.5, cu:"5e", out:1},
  c6s:   {lb:"Cat6 S/FTP",                           c:"#1976D2", dash:[3, 1, 1, 1], od:7.4, cu:"6", sh:1},
  c6sw:  {lb:"Cat6 armoured SWA (direct burial)",    c:"#283593", dash:[6, 1.2],   od:12,  cu:"6",  out:1, sw:1},
  c6ap:  {lb:"Cat6A U/FTP",                          c:"#0D47A1", dash:[4, 1],     od:7.6, cu:"6A", sh:1},
  c6as:  {lb:"Cat6A S/FTP",                          c:"#0A3880", dash:[3, 1, 1, 1], od:7.5, cu:"6A", sh:1},
  c7o:   {lb:"Cat7 S/FTP outdoor (PE)",              c:"#4527A0", dash:[5, 1.2],   od:9.6, cu:"7",  sh:1, out:1},
  c7a:   {lb:"Cat7A S/FTP (ISO/IEC 11801 Class FA)", c:"#512DA8", dash:[3, 1, 1, 1], od:8.5, cu:"7A", sh:1},
  c8:    {lb:"Cat8 S/FTP (Cat8.1, Class I)",         c:"#6A1B9A", dash:[3, 1, 1, 1], od:8.5, cu:"8", sh:1},
  c82:   {lb:"Cat8.2 S/FTP (Class II)",              c:"#8E24AA", dash:[3, 1, 1, 1], od:8.8, cu:"8.2", sh:1},
  fom3:  {lb:"Fibre MM OM3 (indoor)",                c:"#00ACC1", dash:[1.5, 1],   od:6,   fib:{m:"OM3", con:"tight"}},
  fom5:  {lb:"Fibre MM OM5 (indoor)",                c:"#7CB342", dash:[1.5, 1],   od:6,   fib:{m:"OM5", con:"tight"}},
  fos2o: {lb:"Fibre SM OS2 loose tube (outdoor)",    c:"#F9A825", dash:[3, 1],     od:9,   fib:{m:"OS2", con:"loose"}, out:1},
  fos2a: {lb:"Fibre SM OS2 armoured (direct burial)",c:"#F57F17", dash:[4, 1],     od:12,  fib:{m:"OS2", con:"arm"}, out:1},
  fadss: {lb:"Fibre SM ADSS (aerial, pole to pole)", c:"#FFB300", dash:[6, 1.5],   od:11,  fib:{m:"OS2", con:"adss"}, out:1},
  ffig8: {lb:"Fibre SM figure-8 (aerial, messenger)",c:"#FF8F00", dash:[6, 1, 1, 1], od:9, fib:{m:"OS2", con:"fig8"}, out:1},
  fdrop: {lb:"FTTH drop cable SM G.657",             c:"#FBC02D", dash:[1, 1],     od:4,   fib:{m:"OS2", con:"drop"}, out:1},
  fmpo:  {lb:"MPO trunk OM4 (pre-terminated)",       c:"#26A69A", dash:[1.5, 1],   od:7,   fib:{m:"OM4", con:"mpo"}},
  fph30: {lb:"Fire-resistant 2×1.5 mm² PH30 (standard)", c:"#E64A19", dash:[3, 1, 1, 1], od:6.5, fr:30},
  fph120:{lb:"Fire-resistant 2×1.5 mm² PH120 (enhanced)", c:"#BF360C", dash:[3, 1, 1, 1, 1, 1], od:7, fr:120},
  f4c:   {lb:"Fire-resistant 4×1.5 mm² PH120",       c:"#A1360C", dash:[3, 1, 1, 1], od:8.5, fr:120},
  spkfr: {lb:"Speaker cable FR 2×1.5 mm² PH120",     c:"#4A148C", dash:[3, 1.5],   od:7,   fr:120},
  alm8:  {lb:"Alarm cable 8-core 0.22 mm² screened", c:"#880E4F", dash:[2, 1],     od:5.5},
  rs485: {lb:"RS-485 bus 2-pair 24 AWG screened",    c:"#AD1457", dash:[2.5, 1, 0.6, 1], od:6},
  rdr:   {lb:"Reader cable 6-core 0.22 mm² screened",c:"#2E7D32", dash:[2, 1],     od:5.2},
  lock:  {lb:"Lock cable 2×1.0 mm²",                 c:"#1B5E20", dash:[4, 1],     od:6},
  osdp:  {lb:"OSDP bus 2-pair 22 AWG screened",      c:"#33691E", dash:[2.5, 1, 0.6, 1], od:6.2}
});
// the types that were there before v313
[["cat6", {cu:"6"}], ["cat6a", {cu:"6A", sh:1}], ["cat6o", {cu:"6", out:1}], ["fom", {fib:{m:"OM4", con:"tight"}}], ["fsm", {fib:{m:"OS2", con:"tight"}}], ["fire", {fr:1}]]
  .forEach(([k, v]) => { if(DW_CABLES[k]) Object.keys(v).forEach(f => { if(DW_CABLES[k][f] == null) DW_CABLES[k][f] = v[f]; }); });
// power: size (mm²), cores, phases
const DW_CB_PWR = {pwr15:[1.5, 3, 1], pwr25:[2.5, 3, 1], pw4:[4, 3, 1], pw6:[6, 3, 1], pw10:[10, 4, 3], pw16:[16, 4, 3], pw25:[25, 4, 3], pw35:[35, 4, 3],
  pw50:[50, 4, 3], pw70:[70, 4, 3], pw95:[95, 4, 3], pw120:[120, 4, 3], pw185:[185, 4, 3], pw240:[240, 4, 3]};
// The cables each system offers first (the rest are behind "All cables…").
const DW_CB_BYSYS = {
  cctv:["cat6", "c6f", "cat6a", "c6au", "cat6o", "c6ao", "c5e", "fsm", "fos2o", "fos2a", "fadss", "fom", "coax", "pwr15", "pwr25"],
  acs: ["rdr", "osdp", "lock", "alm6", "alm4", "rs485", "cat6", "c5e", "pwr15"],
  ids: ["alm4", "alm6", "alm8", "rs485", "cat6", "pwr15"],
  fa:  ["fph30", "fph120", "fire", "f4c", "pwr15"],
  pa:  ["spk", "spkfr", "fph120", "cat6"],
  net: ["cat6", "c6f", "cat6a", "c6au", "c5e", "c5ef", "c7", "cat6o", "c6ao", "fsm", "fos2o", "fos2a", "fom", "fom3", "fom5", "fmpo", "pwr15"],
  dc:  ["cat6a", "c6au", "cat6", "c7", "fsm", "fom", "fom3", "fom5", "fmpo", "pwr25", "pw4", "pw6", "pw10", "pw16"],
  pole:["cat6o", "c6ao", "fos2o", "fadss", "ffig8", "fos2a", "fdrop", "pwr15", "pwr25", "pw4", "e16", "e70"],
  ftth:["fdrop", "fos2o", "fadss", "ffig8", "fos2a", "fsm"],
  matv:["rg6", "rg11", "coax", "fsm", "pwr15"], nc:["ncb", "cat6", "pwr15"], bms:["bmsb", "rs485", "cat6", "pwr15"], leak:["leak", "alm4", "rs485", "pwr15"]
};
// v353: offered as well, and usual there. Apart from the lists above, which also say whose a cable without devices is.
const DW_CB_MORE = {
  cctv:["c5ef", "c6s", "c6ap", "c6as", "c7", "c7a", "c5o", "c7o", "c6sw"], acs:["c6f", "cat6a", "c6au", "c7", "cat6o", "c6sw"], ids:["c5e", "c6f", "cat6a", "c7"], pa:["c6f", "cat6a", "c7"], nc:["cat6a", "c7"], bms:["c6f", "cat6a", "c7"],
  net:["c6s", "c6ap", "c6as", "c7a", "c8", "c82", "c5o", "c7o", "c6sw"], dc:["c6f", "c6s", "c6ap", "c6as", "c7a", "c8", "c82"], pole:["c5o", "c7o", "c6sw"]
};
// ── Copper: category, connector, class ──────────────────────────────────────
// Cat7 and Cat7A are categories of ISO/IEC 11801 only (TIA has none), and their connector is not the RJ45: it is GG45 or ARJ45 (IEC 61076-3-110) or
// TERA (IEC 61076-3-104). With shielded RJ45 jacks, the usual way, the link is Class EA, as Cat6A. Cat8 has both: 8.1 on RJ45 (IEC 60603-7-81,
// Class I), 8.2 on GG45, ARJ45 or TERA (Class II); 25G and 40GBASE-T on 24 m of cable and two cords of 3 m.
// A category in a key may carry its connector: "7g" GG45, "7t" TERA; "7" is RJ45.
const DW_CB_CAT = {
  "5e":{cls:"Class D", mhz:100, sp:"1000BASE-T"}, "6":{cls:"Class E", mhz:250, sp:"1000BASE-T"}, "6A":{cls:"Class EA", mhz:500, sp:"10GBASE-T"},
  "7":{cls:"Class F", mhz:600, sp:"10GBASE-T", hi:1, rj:"6A"}, "7A":{cls:"Class FA", mhz:1000, sp:"10GBASE-T", hi:1, rj:"6A"},
  "8":{cls:"Class I", mhz:2000, sp:"25G and 40GBASE-T, to 30 m"}, "8.2":{cls:"Class II", mhz:2000, sp:"25G and 40GBASE-T, to 30 m", hi:1, rj:"8"}
};
const DW_CB_JC = {g:["GG45 / ARJ45", "GG45", "IEC 61076-3-110"], t:["TERA", "TERA", "IEC 61076-3-104"]};
function dwCbCatOf(s){ const m = /^(5e|6A|6|7A|7|8\.2|8)([gt])?$/.exec(String(s || "")); return m ? {cat:m[1], jc:m[2] && DW_CB_CAT[m[1]].hi ? m[2] : ""} : {cat:String(s || "6"), jc:""}; }
// The connector of a cable's ends: "" RJ45, "g", "t"
function dwCbJc(c){ const T = DW_CABLES[c && c.t] || {}, K = DW_CB_CAT[T.cu]; return K && K.hi && DW_CB_JC[c.jc] ? c.jc : ""; }
// What the finished link is, by its cable and its connectors
function dwCbLinkOf(cat, jc){ const K = DW_CB_CAT[cat]; if(!K) return null; const e = K.hi && !jc ? DW_CB_CAT[K.rj] : K; return Object.assign({as:K.hi && !jc ? K.rj : ""}, e); }
// "Cat7", "Cat7 GG45": for lists; the RJ45 part that suits a Cat7 cable is Cat6A (Cat8.1 for Cat8.2)
function dwCbCatLb(s){ const q = dwCbCatOf(s); return "Cat" + q.cat + (q.jc ? " " + DW_CB_JC[q.jc][1] : ""); }
// The cord of a link on RJ45 is the same for Cat7 and Cat7A, and for Cat8.1 and Cat8.2: one line of the BOQ
function _dwCbPcOf(k){ return k === "7A" ? "7" : k === "8.2" ? "8" : k; }
function _dwCbRjFor(cat){ const K = DW_CB_CAT[cat]; return K && K.hi ? K.rj : ""; }
const DW_CB_CONN = ["LC", "SC", "FC", "ST", "MPO"];
const DW_CB_CORES = [1, 2, 4, 6, 8, 12, 16, 24, 36, 48, 72, 96, 144];
// TIA-598-D colour code, fibres and tubes alike
const DW_CB_COL = ["Blue", "Orange", "Green", "Brown", "Slate", "White", "Red", "Black", "Yellow", "Violet", "Rose", "Aqua"];
// Ethernet over fibre: reach (m) and channel loss (dB), IEEE 802.3.
// A starting point — the transceiver's own datasheet decides.
const DW_CB_APP = {
  "10gsr": {lb:"10GBASE-SR (10 GbE, 850 nm)",  mm:1, len:{OM3:300, OM4:400, OM5:400}, db:{OM3:2.6, OM4:2.9, OM5:2.9}},
  "1000sx":{lb:"1000BASE-SX (1 GbE, 850 nm)",  mm:1, len:{OM3:550, OM4:550, OM5:550}, db:{OM3:3.56, OM4:3.56, OM5:3.56}},
  "10glr": {lb:"10GBASE-LR (10 GbE, 1310 nm)", sm:1, len:{OS2:10000}, db:{OS2:6.2}},
  "1000lx":{lb:"1000BASE-LX (1 GbE, 1310 nm)", sm:1, len:{OS2:5000}, db:{OS2:4.57}},
  "pon":   {lb:"Part of a PON (see the PON budget)"},
  "own":   {lb:"My own budget"}
};
// PLC splitter insertion loss, typical maximum (dB, Telcordia GR-1209)
const DW_CB_SPL = {"1:2":3.7, "1:4":7.3, "1:8":10.5, "1:16":13.7, "1:32":17.1, "1:64":20.5};
// PON optical classes: [lowest, highest] loss the link may have (dB)
const DW_CB_PONCLS = {"B+":{lb:"GPON class B+ (ITU-T G.984.2)", min:13, max:28}, "C+":{lb:"GPON class C+ (ITU-T G.984.2)", min:17, max:32},
  "N1":{lb:"XGS-PON N1 (ITU-T G.9807.1)", min:14, max:29}, "N2":{lb:"XGS-PON N2 (ITU-T G.9807.1)", min:16, max:31}, "E1":{lb:"XGS-PON E1 (ITU-T G.9807.1)", min:18, max:33}};
// The values the checks use; each drawing can change them.
const DW_CB_PAR = {attSM:0.4, attMM:3.5, conn:0.75, spl:0.3, margin:3, clip:0.4, pp:24, odf:24, vlim:5};
const DW_CB_PARLB = {attSM:"Single-mode loss (dB/km)", attMM:"Multimode loss at 850 nm (dB/km)", conn:"Connector pair (dB)", spl:"Splice (dB)", margin:"PON safety margin (dB)",
  clip:"Fire cable clip spacing (m)", pp:"Copper patch panel ports", odf:"Fibre patch panel ports", vlim:"Voltage drop limit (%)"};
// Items you can add to a link by hand (they are never counted for you).
const DW_CB_OPT = {poe:"PoE injector", mc:"Media converter (copper–fibre)", sfp:"SFP transceiver", spd:"Ethernet surge protector (IEC 61643-21)", jb:"Junction box",
  cord:"Patch cord (extra)", gland:"Cable gland", ties:"Cable ties (pack)", label:"Cable labels (pair)", sleeve:"Heat-shrink sleeve", ext:"PoE extender"};

// Long notes in two or more rows, so a table never cuts them.
function _dwCbLines(t, n){
  const out = []; let cur = "";
  String(t).split(" ").forEach(w => { if(cur && (cur + " " + w).length > (n || 150)){ out.push(cur); cur = w; } else cur = cur ? cur + " " + w : w; });
  if(cur) out.push(cur);
  return out;
}
function _dwCbN(v, def){ const n = Number(v); return isFinite(n) && v !== "" && v != null ? n : def; }
function dwCbPar(d, k){ const v = d && d.cbPar && d.cbPar[k]; return _dwCbN(v, DW_CB_PAR[k]); }
// Your own cable types, kept in the drawing: registered by key "x_<id>".
function dwCbReg(d){
  ((d && d.cbX) || []).forEach(x => {
    if(!x || !x.id) return;
    const k = "x_" + x.id, fib = x.fam === "fib" ? {m:x.fm || "OS2", con:"loose"} : null;
    DW_CABLES[k] = Object.assign(DW_CABLES[k] || {}, {lb:x.lb || "My cable", c:x.c || "#607D8B", dash:[2, 1], od:Number(x.od) || 6, own:1, sys:x.sys || "",
      fib, cu:x.fam === "cu" ? (x.cat || "6") : undefined, sh:x.fam === "cu" && x.sh ? 1 : undefined, fr:x.fam === "fr" ? 1 : undefined});
  });
}
function dwCbFam(t){
  const T = DW_CABLES[t] || {};
  if(T.fib) return "fib";
  if(T.cu) return "cu";
  if(DW_CB_PWR[t] || T.pw) return "pwr";
  if(T.fr) return "fr";
  if(T.pipe) return "pipe";
  return "oth";
}
// v347: every cable type of this drawing: the ones kept in other drawings opened today were offered as well, and turned
// into "Cat6" the next time
function _dwCbAllTypes(d){ const mine = new Set(((d && d.cbX) || []).map(x => "x_" + x.id)); return Object.keys(DW_CABLES).filter(k => !DW_CABLES[k].own || mine.has(k)); }
// Which cables a system offers first.
function dwCbTypesFor(sys, d){
  let L = DW_CB_BYSYS[sys];
  if(!L){
    const all = Object.keys(DW_CABLES);
    if(sys === "pwr" || sys === "lit") L = [...new Set(["pwr15", "pwr25"].concat(all.filter(k => DW_CABLES[k].pw)))];      // v375: each once
    else if(sys === "ern") L = all.filter(k => DW_CABLES[k].er);
    else if(typeof dwGsCableTypes === "function") L = dwGsCableTypes(sys) || [];
    else L = [];
  }
  L = L.concat((DW_CB_MORE[sys] || []).filter(k => L.indexOf(k) < 0)).filter(k => DW_CABLES[k]);
  ((d && d.cbX) || []).forEach(x => { const k = "x_" + x.id; if(DW_CABLES[k] && (!x.sys || x.sys === sys) && L.indexOf(k) < 0) L.push(k); });
  return L;
}
// v353: the choices of a cable list, by family: copper by its category, then fibre, then the rest
function _dwCbOpts(L, cur){
  const O = ["5e", "6", "6A", "7", "7A", "8", "8.2"], G = [["Copper data", []], ["Fibre", []], ["Power, control and others", []]];
  L.filter(k => DW_CABLES[k]).forEach(k => { const f = dwCbFam(k); G[f === "cu" ? 0 : f === "fib" ? 1 : 2][1].push(k); });
  G[0][1] = G[0][1].map((k, i) => [k, O.indexOf(String(DW_CABLES[k].cu)), i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
  const op = k => `<option value="${_dwEsc(k)}" ${k === cur ? "selected" : ""}>${_dwEsc(DW_CABLES[k].lb)}</option>`, on = G.filter(g => g[1].length);
  return on.length > 1 && L.length > 6 ? on.map(g => `<optgroup label="${g[0]}">${g[1].map(op).join("")}</optgroup>`).join("") : on.map(g => g[1].map(op).join("")).join("");
}
function dwCbSysOf(c, d){
  if(c && c.sys && DW_SYS[c.sys]) return c.sys;
  for(const id of [c.from, c.to]){ const it = id && (d.items || []).find(x => x.id === id), K = it && dwKind(it.k); if(K && !K.rack && !K.pole) return K.sys; }      // v376: from a rack to a device it is the device's
  const s = Object.keys(DW_CB_BYSYS).find(k => DW_CB_BYSYS[k].indexOf(c.t) >= 0);
  return s || "net";
}
function _dwCbDefFor(sys, d){
  const L = dwCbTypesFor(sys, d), def = DW_CABLE_BY_SYS[sys];
  return L.indexOf(def) >= 0 ? def : (L[0] || def || "cat6");
}

// ── Fibre details of one cable ──────────────────────────────────────────────
function dwCbFib(c, d){
  const T = DW_CABLES[c.t] || {}, F = T.fib; if(!F) return null;
  const sys = c.sys || (d ? dwCbSysOf(c, d) : "");
  const sm = F.m === "OS2", con = F.con;
  const defCores = con === "drop" ? 1 : con === "adss" ? 24 : con === "mpo" ? 24 : con === "tight" ? 2 : 12;
  const n = Math.max(1, Math.round(_dwCbN(c.fc, defCores)));
  const u = Math.max(0, Math.min(n, Math.round(_dwCbN(c.fu, Math.min(n, 2)))));
  const cn = con === "mpo" ? "MPO" : (DW_CB_CONN.indexOf(c.cn) >= 0 ? c.cn : (con === "drop" ? "SC" : "LC"));
  const pol = c.pol === "APC" || c.pol === "UPC" ? c.pol : (con === "drop" || (sm && sys === "ftth") ? "APC" : "UPC");
  const cn2 = DW_CB_CONN.indexOf(c.cn2) >= 0 ? c.cn2 : (con === "drop" ? "SC" : "LC");
  const pol2 = c.pol2 === "APC" || c.pol2 === "UPC" ? c.pol2 : (con === "drop" ? "APC" : "UPC");
  // v342: an application chosen before the cable was changed between multimode and
  // single mode does not suit it any more: its budget was dropped without a word
  const A0 = DW_CB_APP[c.app], app = A0 && !(A0.mm && sm) && !(A0.sm && !sm) ? c.app : con === "drop" || sys === "ftth" ? "pon" : sm ? "10glr" : "10gsr";
  return {T, m:F.m, sm, con, n, u, cn, pol, cn2, pol2, app, clo:Math.max(0, Math.round(_dwCbN(c.clo, 0))), dup:n >= 2};
}
function _dwCbCoreLb(n){ return n === 1 ? "1-core (simplex)" : n === 2 ? "2-core (duplex)" : n + "-core"; }
// "Fibre SM OS2 loose tube (outdoor) — 24-core"
function dwCbLabel(c){
  const T = DW_CABLES[c.t] || DW_CABLES.cat6, F = dwCbFib(c);
  return F ? `${T.lb} — ${_dwCbCoreLb(F.n)}` : T.lb;
}
// v352: how many equal cables run side by side in one drawn line (a double outlet: two)
function dwCbNq(c){ return Math.max(1, Math.min(96, Math.round(Number(c && c.nq)) || 1)); }
function dwCbNqLb(c){ const n = dwCbNq(c); return (n > 1 ? n + " × " : "") + dwCbLabel(c); }
function dwCbBoqKey(c){ const F = dwCbFib(c); return "cab|" + c.t + (F ? "|" + F.n : ""); }
function _dwCbModel(d, k){ return ((d.cat || {})[k] || {}).m || ""; }
function _dwCbLbOv(d, k){ return ((d.cat || {})[k] || {}).lb || ""; }

// ── What sits at each end of a cable ────────────────────────────────────────
// panel: the cable ends on a patch panel / ODF there; a switch or a control
// panel on its own takes the plug (copper) or the pigtails (fibre) itself.
const _DW_CB_PANEL = new Set(["net_odf", "net_cab", "ftth_odf", "ftth_olt"]);
const _DW_CB_BOX = new Set(["ftth_fdb", "ftth_fat", "ftth_atb", "ftth_clo", "ftth_spl"]);
function _dwCbEnd(c, d, id){
  const it = id && (d.items || []).find(x => x.id === id);
  if(!it) return {role:"none"};
  const K = dwKind(it.k) || {};
  const role = K.rack || _DW_CB_PANEL.has(it.k) ? "panel" : K.pole || _DW_CB_BOX.has(it.k) ? "box" : it.k === "net_dp" || (typeof dwNtIs === "function" && dwNtIs(it)) ? "outlet" : "dev";
  return {it, K, role};
}
// v347: a cable that ends on another floor (c.xf): "GF · RK-01" where its To was left empty in the schedules,
// and the device there, so that the plugs, pigtails or glands of that end are counted (only one end was)
function _dwCbTo(c, d, tg){ return c.xf && d && d.bld && typeof dwBldXfTo === "function" ? dwBldXfTo(c, d) : tg(c.to); }
function _dwCbFar(c, d){ const q = c.xf && !c.to && typeof dwBldXfOf === "function" ? dwBldXfOf(c, d) : null; return q && q.it && q.o ? Object.assign(_dwCbEnd(c, q.o, q.it.id), {far:1}) : _dwCbEnd(c, d, c.to); }
// v352: does this cable go on from a consolidation point to an outlet (not up to the rack)?
function _dwCbCpDn(c, E, d){ const o = _dwCbEnd(c, d, c.from === E.it.id ? c.to : c.from); return o.role !== "panel" && o.role !== "none"; }
// The accessory key's words.
function dwCbAccLb(k, d){
  const own = _dwCbLbOv(d, k); if(own) return own;
  const p = k.split("|");
  const cuLb = c => "Cat" + c, q = dwCbCatOf(p[1]), J = DW_CB_JC[q.jc], rj = !q.jc && _dwCbRjFor(q.cat);      // v353: an RJ45 part for a Cat7 cable is a Cat6A part, and is ordered as one
  if((rj || J) && /^(rj45|ks|pp|pc)$/.test(p[0])){
    const fr = `, for ${cuLb(q.cat)} cable`;
    if(p[0] === "rj45") return J ? `${J[1]} plug, ${cuLb(q.cat)}, shielded (${J[2]})` : `RJ45 plug with boot, ${cuLb(rj)} shielded${fr}`;
    if(p[0] === "ks") return J ? `${J[0]} jack, ${cuLb(q.cat)}, shielded (${J[2]})` : `Keystone jack RJ45, ${cuLb(rj)} shielded${fr}`;
    if(p[0] === "pp") return J ? `Copper patch panel ${p[2] || 24}-port 1U, with ${J[0]} jacks, ${cuLb(q.cat)}` : `Copper patch panel ${p[2] || 24}-port 1U, RJ45 ${cuLb(rj)} shielded${fr}`;
    return `Patch cord ${J ? `${cuLb(q.cat)} ${J[1]} to RJ45` : cuLb(rj) + " shielded"}${p[2] === "u" ? ", user side (outlet to device)" : ", rack side (panel to switch)"}`;
  }
  if(p[1] === "8" && /^(rj45|ks|pc)$/.test(p[0])) return p[0] === "rj45" ? "RJ45 plug with boot, Cat8 shielded" : p[0] === "ks" ? "Keystone jack, Cat8 (8.1) shielded" : `Patch cord Cat8 shielded, ${p[2] === "u" ? "user side (outlet to device)" : "rack side (panel to switch)"}`;      // Cat8 comes shielded only
  switch(p[0]){
    case "rj45": return `RJ45 plug with boot, ${cuLb(p[1])}${p[2] === "s" ? " shielded" : ""}`;
    case "ks":   return `Keystone jack, ${cuLb(p[1])}${p[2] === "s" ? " shielded" : ""}`;
    case "fp":   return "Faceplate, 2-port, with shutters";
    case "pp":   return `Copper patch panel ${p[2] || 24}-port 1U, ${cuLb(p[1])}`;
    case "pc":   return `Patch cord ${cuLb(p[1])}${p[2] === "u" ? ", user side (outlet to device)" : ", rack side (panel to switch)"}`;
    case "pig":  return `Pigtail ${p[1]} ${p[2]}/${p[3]}, 1.5 m`;
    case "adp":  return `Adapter ${p[1]}/${p[2]} ${p[3] === "d" ? "duplex" : "simplex"}`;
    case "fpc":  return `Patch cord ${p[1]} ${p[2]} ${p[3] === "d" ? "duplex" : "simplex"}, 2 m`;
    case "slv":  return "Splice protection sleeve 60 mm";
    case "tray": return "Splice tray, 12 fibres";
    case "ftb":  return `Fibre termination box ${p[1]}-port (wall or pole)`;
    case "odfp": return `Fibre patch panel / ODF ${p[2] || 24}-port 1U, ${p[1]} adapters`;
    case "fcon": return `Field-installable fast connector ${p[1]}/${p[2]}`;
    case "mpoc": return `MPO–LC cassette 12 fibres, ${p[1]}`;
    case "clo":  return "Splice closure (in-line or dome), with trays";
    case "spd":  return "Ethernet surge protector, outdoor (IEC 61643-21)";
    case "jb":   return "Junction box, IP66 (camera back box)";
    case "gland":return `Cable gland for ${p[1]} mm² armoured cable`;
    case "lug":  return `Crimp lug ${p[1]} mm²`;
    case "clip": return "Fire-rated cable clip, metal (BS 5839-1)";
    case "opt":  return DW_CB_OPT[p[1]] || p[1];
    case "x": { const X = ((d.catX || []).find(q => q.id === p[1])); return X ? X.lb || "My item" : "My item (removed)"; }
    default: return k;
  }
}
function dwCbAccUnit(k, d){
  if(k.split("|")[0] === "x"){ const X = (d.catX || []).find(q => q.id === k.split("|")[1]); return (X && X.u) || "No."; }
  return k === "opt|ties" ? "Pack" : "No.";
}
// The accessories of one link, counted from its ends, then what was changed
// by hand. rows: [{k, q, auto}]; panels are summed per rack in dwCbAccAll.
function dwCbAcc(c, d){
  const auto = {}, ports = [], farPorts = [], fam = dwCbFam(c.t), T = DW_CABLES[c.t] || {};
  const put = (k, n) => { if(n > 0) auto[k] = (auto[k] || 0) + n; };
  const ends = [_dwCbEnd(c, d, c.from), _dwCbFar(c, d)], port = (E, o) => { (E.far ? farPorts : ports).push(o); };      // the panel in a rack on another floor goes to that floor's list (dwCbAccAll)
  if(fam === "cu"){
    const cat = T.cu + dwCbJc(c), s = T.sh ? "s" : "u";      // v353: with its connector
    ends.forEach(E => {
      if(E.role === "none") return;
      if(E.role === "panel"){ port(E, {id:E.it.id, f:"cu", cat, n:1}); put(`pc|${_dwCbPcOf(cat)}|r`, 1); }
      else if(E.role === "outlet" && typeof dwNtOn === "function" && dwNtOn(E.it)){ if(E.it.k === "net_cp" && _dwCbCpDn(c, E, d)) put(`rj45|${cat}|${s}`, 1); }      // v352: the outlet counts its own jacks, plate and cords (84); a cable that leaves a consolidation point has a plug there
      else if(E.role === "outlet"){ put(`ks|${cat}|${s}`, 1); port(E, {id:E.it.id, f:"fp", n:1}); put(`pc|${_dwCbPcOf(cat)}|u`, 1); }
      else {
        put(`rj45|${T.cu}|${s}`, 1);      // a camera, reader or AP has an RJ45 port, whatever the panel has
        if(T.out){ put("spd", 1); if(E.K.cam) put("jb", 1); }
      }
    });
  } else if(fam === "fib"){
    const F = dwCbFib(c, d);
    ends.forEach(E => {
      if(E.role === "none") return;
      if(F.con === "mpo"){ put(`mpoc|${F.m}`, Math.ceil(F.n / 12)); if(F.u) put(`fpc|${F.m}|LC/${F.pol}-${F.cn2}/${F.pol2}|d`, Math.ceil(F.u / 2)); return; }
      // v347: in a splice closure the cores of two cables are spliced together: a sleeve for each pair, no pigtails, adapters or cords
      if(E.it.k === "ftth_clo"){ put("slv", Math.ceil(F.n / 2)); return; }
      if(F.con === "drop" && E.role === "dev"){ put(`fcon|${F.cn}|${F.pol}`, F.n); return; }
      put(`pig|${F.m}|${F.cn}|${F.pol}`, F.n);
      put(`slv`, F.n);
      if(E.role === "outlet" && typeof dwNtOn === "function" && dwNtOn(E.it)) return;      // v352: the outlet counts its own adapters and cords (84)
      put(`tray`, Math.ceil(F.n / 12));
      if(F.cn === "LC") put(`adp|LC|${F.pol}|d`, Math.ceil(F.n / 2)); else put(`adp|${F.cn}|${F.pol}|s`, F.n);
      if(F.u) put(`fpc|${F.m}|${F.cn}/${F.pol}-${F.cn2}/${F.pol2}|${F.u >= 2 ? "d" : "s"}`, F.u >= 2 ? Math.ceil(F.u / 2) : F.u);
      if(E.role === "panel"){ if(!/^(net_odf|ftth_odf)$/.test(E.it.k)) port(E, {id:E.it.id, f:"fib", cn:F.cn, n:F.n}); }
      else if(E.role === "dev") put(`ftb|${[2, 4, 8, 12, 24, 48].find(v => v >= F.n) || 48}`, 1);
    });
    if(F.clo){ put("clo", F.clo); put("slv", F.n * F.clo); }
  } else if(fam === "pwr"){
    const P = DW_CB_PWR[c.t];
    if(P && P[0] >= 10){ const n = ends.filter(E => E.role !== "none").length || 2; put(`gland|${P[0]}`, n); put(`lug|${P[0]}`, P[1] * n); }
  } else if(fam === "fr"){
    const L = dwCableLen(c, d);
    if(L.ok) put("clip", Math.ceil((L.plan + L.vert) / Math.max(0.1, dwCbPar(d, "clip"))));
  }
  if(typeof dwGsAcc === "function") dwGsAcc(c, d, put);
  const nq = dwCbNq(c); if(nq > 1){ Object.keys(auto).forEach(k => { if(k !== "clip" && k !== "clo") auto[k] *= nq; }); ports.concat(farPorts).forEach(p => { p.n *= nq; }); }      // v352
  const ov = c.acc || {}, rows = [];
  Object.keys(auto).forEach(k => rows.push({k, q:ov[k] != null ? Number(ov[k]) || 0 : auto[k], auto:auto[k], set:ov[k] != null}));
  Object.keys(ov).forEach(k => { if(auto[k] == null) rows.push({k, q:Number(ov[k]) || 0, auto:0, set:true}); });
  return {rows, ports, farPorts, ends};
}
// Patch panels and faceplates, summed for each rack, switch or outlet.
function dwCbAccAll(d){
  const tot = {}, per = [], P = {}, panel = p => { const key = p.id + "|" + p.f + "|" + (p.cat || p.cn || ""); P[key] = P[key] || Object.assign({}, p, {n:0}); P[key].n += p.n; };
  (d.cables || []).forEach(c => {
    const A = dwCbAcc(c, d);
    A.rows.forEach(r => { if(r.q > 0) tot[r.k] = (tot[r.k] || 0) + r.q; });
    per.push({c, rows:A.rows});
    A.ports.forEach(panel);
  });
  if(d.bld && typeof dwBldIncoming === "function") dwBldIncoming(d).forEach(({c, from}) => dwCbAcc(c, from).farPorts.forEach(panel));      // v347: the ports of cables that come from other floors
  const hasEq = (id, t) => { const it = (d.items || []).find(x => x.id === id); return !!(it && ((it.p || {}).eq || []).some(q => q.t === t)); };
  const note = [];
  Object.keys(P).forEach(key => {
    const p = P[key], it = (d.items || []).find(x => x.id === p.id), tag = it ? it.tag || "" : "";
    if(p.f === "fp"){ const k = "fp"; tot[k] = (tot[k] || 0) + Math.ceil(p.n / 2); return; }
    if(p.f === "cu"){
      if(hasEq(p.id, "patch")){ note.push(`${tag}: copper patch panels are in its rack elevation`); return; }
      const ppn = dwCbPar(d, "pp") >= 48 ? 48 : 24, k = `pp|${p.cat}|${ppn}`; tot[k] = (tot[k] || 0) + Math.ceil(p.n / ppn); return;
    }
    if(p.f === "fib"){
      if(hasEq(p.id, "odf")){ note.push(`${tag}: fibre panels are in its rack elevation`); return; }
      const n = dwCbPar(d, "odf"), on = n >= 48 ? 48 : n <= 12 ? 12 : 24, k = `odfp|${p.cn}|${on}`; tot[k] = (tot[k] || 0) + Math.ceil(p.n / on);
    }
  });
  const order = ["rj45", "ks", "fp", "pc", "pp", "spd", "jb", "pig", "adp", "fpc", "slv", "tray", "odfp", "ftb", "mpoc", "fcon", "clo", "gland", "lug", "clip", "opt", "x"];
  const keys = Object.keys(tot).filter(k => tot[k] > 0).sort((a, b) => (order.indexOf(a.split("|")[0]) - order.indexOf(b.split("|")[0])) || a.localeCompare(b));
  return {tot, keys, per, note:note.filter((n, i) => note.indexOf(n) === i)};      // v347: once for each rack, not for each category
}

// ── Checks while drawing (warnings, never a block) ──────────────────────────
function dwCbLoss(c, d){
  const F = dwCbFib(c, d); if(!F) return null;
  const L = dwCableLen(c, d); if(!L.ok) return {F, ok:false};
  const km = L.total / 1000, att = F.sm ? dwCbPar(d, "attSM") : dwCbPar(d, "attMM");
  const ends = [c.from, c.to].filter(id => (d.items || []).some(x => x.id === id)).length;
  const pairs = F.con === "mpo" ? 2 : Math.max(2, ends), splices = F.con === "mpo" ? 0 : (F.con === "drop" ? ends : 2) + F.clo;
  const db = km * att + pairs * dwCbPar(d, "conn") + splices * dwCbPar(d, "spl");
  const A = DW_CB_APP[F.app] || {};
  let max = null, len = null;
  if(F.app === "own") max = _dwCbN(c.bud, null);
  else if(A.db){ max = A.db[F.m] != null ? A.db[F.m] : null; len = A.len[F.m] != null ? A.len[F.m] : null; }
  return {F, ok:true, km, att, pairs, splices, db, max, len, m:L.total};
}
function dwCbVd(c, d){
  const P = DW_CB_PWR[c.t]; if(!P) return null;
  const L = dwCableLen(c, d); if(!L.ok) return {ok:false};
  const three = P[2] === 3, V = _dwCbN(c.v, three ? 400 : 230), pf = Math.min(1, Math.max(0.5, _dwCbN(c.pf, 0.9)));
  let W = _dwCbN(c.ld, null), src = "";
  if(W == null && typeof dwMepLoadW === "function"){
    // v347: the load is the end that is not the board, whichever way the cable was drawn: from the device to its board it was
    // not worked out at all. A device fed from a rack is the load, not the whole rack (a socket or an isolator feeds the rack)
    const E2 = [c.to, c.from].map(id => (d.items || []).find(x => x.id === id)).filter(x => { const K = x && dwKind(x.k); return K && !K.panel; });
    const it = E2.length === 2 && dwKind(E2[0].k).rack && !dwKind(E2[1].k).rack && dwKind(E2[1].k).sys !== "pwr" ? E2[1] : E2.length === 2 && dwKind(E2[1].k).rack && dwKind(E2[0].k).sys === "pwr" ? E2[1] : E2[0];
    if(it){ W = typeof _dwmLoadOf === "function" ? _dwmLoadOf(it, dwKind(it.k).rack ? _dwmPoe(d) : null) : dwMepLoadW(it); src = it.tag || ""; }
  }
  if(!(W > 0)) return {ok:true, none:true, V};
  const I = three ? W / (Math.sqrt(3) * V * pf) : W / (V * pf), rho = 0.0225, len = L.plan + L.vert;
  // v342: the whole formula of IEC 60364-5-52 Annex G, b·(ρ/S·cosφ + λ·sinφ)·L·I with
  // λ = 0.08 mΩ/m: without cosφ a small cable read too high, without λ a large one too low
  const dv = (three ? Math.sqrt(3) : 2) * len * I * (rho / P[0] * pf + 0.00008 * Math.sqrt(1 - pf * pf)), pct = dv / V * 100;
  const lit = [c.from, c.to].some(id => { const it = (d.items || []).find(x => x.id === id); return it && dwSysOf(it) === "lit"; });
  const lim = _dwCbN(c.vlim, lit ? 3 : dwCbPar(d, "vlim"));
  return {ok:true, V, W, I, dv, pct, lim, len, three, src};
}
// All the warnings of one cable: [{t, std}]
function dwCbChecks(c, d){
  const out = [], T = DW_CABLES[c.t] || {}, fam = dwCbFam(c.t), L = dwCableLen(c, d);
  if(fam === "cu" && L.ok){
    const link = L.plan + L.vert;
    if(link > 90) out.push({t:`Permanent link about ${dwFmtLen(link)} m — over 90 m (channel 100 m with cords). Use fibre, a switch nearer, or an extender.`, std:"TIA-568.2-D, ISO/IEC 11801-1"});
    else if(/^8/.test(String(T.cu)) && link > 24) out.push({t:`About ${dwFmtLen(link)} m of Cat8. 25G and 40GBASE-T reach 24 m of cable and two cords of 3 m; longer, it works as Cat6A.`, std:"ISO/IEC 11801-1, IEEE 802.3bq"});      // v353
    if(dwCbJc(c)) [_dwCbEnd(c, d, c.from), _dwCbFar(c, d)].forEach(E => { if(E.role === "dev") out.push({t:`${E.it.tag || (E.K && E.K.lb) || "The device"} has an RJ45 port: the ${DW_CB_JC[c.jc][1]} link works as Cat6A up to it.`, std:"ISO/IEC 11801-1"}); });
  }
  if(fam === "fib"){
    const X = dwCbLoss(c, d);
    if(X && X.ok && X.max != null && X.db > X.max) out.push({t:`Fibre loss about ${X.db.toFixed(2)} dB — over the ${X.max} dB budget of ${DW_CB_APP[X.F.app].lb}.`, std:"IEEE 802.3, TIA-568.3-D"});
    if(X && X.ok && X.len != null && X.m > X.len) out.push({t:`${dwFmtLen(X.m)} m of ${X.F.m} — longer than the ${X.len} m reach of ${DW_CB_APP[X.F.app].lb}.`, std:"IEEE 802.3"});
    const F = X && X.F;
    if(F && _dwCbN(c.fu, 0) > F.n) out.push({t:"More cores in use than the cable has.", std:""});
  }
  if(fam === "pwr"){
    const V = dwCbVd(c, d);
    if(V && V.ok && !V.none && V.pct > V.lim) out.push({t:`Voltage drop about ${V.pct.toFixed(1)}% at ${Math.round(V.W)} W over ${dwFmtLen(V.len)} m — over ${V.lim}%. Use a larger size.`, std:"IEC 60364-5-52 (Annex G)"});
  }
  // does the cable suit what it connects?
  if(!T.own) [c.from, c.to].forEach(id => {
    const it = id && (d.items || []).find(x => x.id === id), K = it && dwKind(it.k);
    if(!K || K.rack || K.pole || K.panel || /^(net_cab|ftth_clo)$/.test(it.k)) return;
    if(fam === "pwr" || c.t === "e16" || c.t === "e70" || c.t === "ecu" || c.t === "ldc") return;
    const sys = K.sys;
    if(sys === "fa" && !T.fr){ out.push({t:`${it.tag || K.lb}: fire alarm wiring needs fire-resistant cable.`, std:"BS 5839-1, EN 54"}); return; }
    const L2 = dwCbTypesFor(sys, d); if(T.cu && L2.some(k => DW_CABLES[k].cu)) return;      // v353: any data cable, where one is usual
    if(L2.length && L2.indexOf(c.t) < 0) out.push({t:`${T.lb || c.t} is not a usual cable for ${it.tag ? it.tag + " (" + K.lb + ")" : K.lb}.`, std:""});
  });
  const seen = new Set();
  return out.filter(w => !seen.has(w.t) && seen.add(w.t));
}
function dwCbAllChecks(d){
  const out = [];
  (d.cables || []).forEach(c => dwCbChecks(c, d).forEach(w => out.push({c, w})));
  if(typeof dwCbPon === "function") dwCbPon(d).rows.forEach(r => r.warn.forEach(t => out.push({c:null, w:{t:(r.ont ? r.ont + ": " : "") + t, std:"ITU-T G.984 / G.9807"}})));
  return out;
}

// ── FTTH: the loss from each OLT to each ONT ────────────────────────────────
const _DW_CB_NODE = {ftth_olt:[1, 0], ftth_odf:[1, 1], ftth_fdb:[1, 1], ftth_fat:[1, 1], ftth_atb:[1, 1], ftth_ont:[1, 0], ftth_spl:[1, 2], ftth_clo:[0, 1]};
function dwCbSplitOf(it){
  if(!it) return null;
  const r = (it.p || {}).ratio;
  if(it.k === "ftth_spl") return DW_CB_SPL[r] != null ? r : "1:8";
  if(it.k === "ftth_fdb" || it.k === "ftth_fat") return DW_CB_SPL[r] != null ? r : null;
  return null;
}
function dwCbPon(d){
  const items = d.items || [], byId = {}; items.forEach(it => { byId[it.id] = it; });
  const adj = {};
  (d.cables || []).forEach(c => {
    if(dwCbFam(c.t) !== "fib" || !byId[c.from] || !byId[c.to] || c.from === c.to) return;
    (adj[c.from] = adj[c.from] || []).push({to:c.to, c}); (adj[c.to] = adj[c.to] || []).push({to:c.from, c});
  });
  const rows = [], reached = new Set(), cap = 4000;
  let count = 0;
  items.filter(it => it.k === "ftth_olt").forEach(olt => {
    const cls = DW_CB_PONCLS[(olt.p || {}).cls] ? olt.p.cls : "B+", C = DW_CB_PONCLS[cls];
    const walk = (id, path, cabs, seen) => {
      if(count > cap || path.length > 40) return;
      const it = byId[id];
      if(it && (it.k === "ftth_ont" || (it.k === "ftth_atb" && !(adj[id] || []).some(e => !seen.has(e.to) && byId[e.to] && byId[e.to].k === "ftth_ont")))){
        count++; reached.add(id);
        rows.push(_dwCbPonRow(d, olt, cls, C, path.map(x => byId[x]), cabs));
        if(it.k === "ftth_ont") return;
      }
      (adj[id] || []).forEach(e => { if(seen.has(e.to)) return; const s2 = new Set(seen); s2.add(e.to); walk(e.to, path.concat(e.to), cabs.concat(e.c), s2); });
    };
    walk(olt.id, [olt.id], [], new Set([olt.id]));
  });
  const lone = items.filter(it => it.k === "ftth_ont" && !reached.has(it.id));
  return {rows, lone};
}
function _dwCbPonRow(d, olt, cls, C, nodes, cabs){
  let m = 0, pairs = 0, spl = 0, sdb = 0, split = 1;
  const ok = cabs.every(c => dwCableLen(c, d).ok);
  cabs.forEach(c => { m += dwCableLen(c, d).total; spl += Math.max(0, Math.round(_dwCbN(c.clo, 0))); });
  nodes.forEach(it => { const N = _DW_CB_NODE[it.k] || [1, 1]; pairs += N[0]; spl += N[1]; const r = dwCbSplitOf(it); if(r){ sdb += DW_CB_SPL[r]; split *= Number(r.split(":")[1]) || 1; } });
  const fdb = m / 1000 * dwCbPar(d, "attSM"), cdb = pairs * dwCbPar(d, "conn"), xdb = spl * dwCbPar(d, "spl"), mg = dwCbPar(d, "margin");
  const tot = fdb + cdb + xdb + sdb, warn = [];
  if(!ok) warn.push("Calibrate the drawing to know the fibre length.");
  if(tot + mg > C.max) warn.push(`Loss ${tot.toFixed(1)} dB plus ${mg} dB margin is over the ${C.max} dB of ${cls}.`);
  if(tot < C.min) warn.push(`Loss ${tot.toFixed(1)} dB is under the ${C.min} dB minimum of ${cls}: an attenuator is needed at the ONT.`);
  if(m > 20000) warn.push(`${(m / 1000).toFixed(1)} km is over the 20 km reach.`);
  if(split > (cls === "C+" || cls === "E1" ? 128 : 64)) warn.push(`Split 1:${split} is more than this OLT class serves.`);
  if(split === 1) warn.push("No splitter on this path.");
  const ont = nodes[nodes.length - 1];
  return {olt:olt.tag || "", ont:ont.tag || "", path:nodes.map(x => x.tag || "").join(" → "), cabs:cabs.map(c => c.tag || "").join(", "), km:m / 1000, pairs, spl, sdb, split, fdb, cdb, xdb, tot, mg, cls, max:C.max, min:C.min, warn};
}

// ── Fibre cores: TIA-598 colours, ports at each end ─────────────────────────
function dwCbCoreRows(d){
  const fib = (d.cables || []).filter(c => dwCbFam(c.t) === "fib").slice().sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
  const next = {}, tg = id => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag || "" : "—"; };
  const port = id => { if(!id) return () => ""; return n => { const s = (next[id] || 0) + 1; next[id] = s + n - 1; return n > 1 ? s + "–" + (s + n - 1) : String(s); }; };
  const rows = [], w = [0.08, 0.05, 0.08, 0.08, 0.14, 0.07, 0.14, 0.07, 0.12, 0.17];
  fib.forEach(c => {
    const F = dwCbFib(c, d), A = port(c.from), B = port(c.to), per = F.n > 12 ? 12 : F.n, tubes = Math.ceil(F.n / per);
    rows.push({sec:`${c.tag || "—"} · ${dwCbLabel(c)} · ${F.cn}/${F.pol}${F.con === "mpo" ? "" : " pigtails"} · ${tg(c.from)} → ${_dwCbTo(c, d, tg)}`});
    rows.push({hd:["CABLE", "CORE", "TUBE", "FIBRE", "FROM", "PORT", "TO", "PORT", "USE", "SERVICE"]});
    for(let i = 0; i < F.u; i++){
      const tube = Math.floor(i / per);
      rows.push([c.tag || "", i + 1, tubes > 1 ? DW_CB_COL[tube % 12] : "—", DW_CB_COL[i % 12], tg(c.from), c.from ? A(1) : "", _dwCbTo(c, d, tg), c.to ? B(1) : "", "In use", i === 0 ? (c.svc || "") : ""]);
    }
    for(let t = 0; t < tubes; t++){
      const a = Math.max(F.u, t * per), b = Math.min(F.n, (t + 1) * per);
      if(b <= a) continue;
      const n = b - a;
      rows.push([c.tag || "", `${a + 1}–${b}`, tubes > 1 ? DW_CB_COL[t % 12] : "—", n === 12 ? "All 12" : `${DW_CB_COL[a % 12]}–${DW_CB_COL[(b - 1) % 12]}`, tg(c.from), c.from ? A(n) : "", _dwCbTo(c, d, tg), c.to ? B(n) : "", "Spare", ""]);
    }
  });
  rows.forEach(r => { const m = Array.isArray(r) && /^(\d+)–\1$/.exec(r[1]); if(m){ r[1] = m[1]; r[3] = String(r[3]).split("–")[0]; } });      // v347: one spare core read 24–24, Aqua–Aqua
  return {w, rows};
}

// ── Tables for the PDF sheets ───────────────────────────────────────────────
function dwCbSchedRows(d){
  const tg = id => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag || "" : ""; };
  const det = !!d.cbDet, rows = [{hd:["TAG", "TYPE", "MODEL", "FROM", "TO", "TO ORDER M", det ? "ACCESSORIES" : "", "CHECK"]}];
  const sorted = (d.cables || []).slice().sort((a, b) => String(a.tag || "").localeCompare(String(b.tag || ""), undefined, {numeric:true}));
  sorted.forEach(c => {
    const L = dwCableLen(c, d), W = dwCbChecks(c, d), A = det ? dwCbAcc(c, d).rows.filter(r => r.q > 0) : [];
    rows.push([c.tag || "", dwCbNqLb(c), c.m || _dwCbModel(d, dwCbBoqKey(c)), tg(c.from), _dwCbTo(c, d, tg), L.ok ? dwCeilM(L.total * dwCbNq(c)) : "",
      A.map(r => `${dwCbAccLb(r.k, d)} ×${r.q}`).join("; "), W.length ? "⚠ " + W.map(x => x.t).join(" ") : "OK"]);
  });
  const S = dwCbAccAll(d);
  if(S.keys.length){
    rows.push({sec:"Accessories — totals for this drawing"});
    rows.push({hd:["ITEM", "DESCRIPTION", "MODEL", "", "", "QTY", "", ""]});
    S.keys.forEach((k, i) => rows.push([i + 1, dwCbAccLb(k, d), _dwCbModel(d, k), "", "", S.tot[k], "", ""]));
    S.note.forEach(n => rows.push(["NOTE", n, "", "", "", "", "", ""]));
  }
  return {w:det ? [0.07, 0.2, 0.1, 0.07, 0.07, 0.06, 0.25, 0.18] : [0.08, 0.26, 0.13, 0.09, 0.09, 0.08, 0, 0.27], rows};
}
function dwCbCheckRows(d){
  const all = dwCbAllChecks(d), tg = id => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag || "" : ""; };
  const rows = all.length ? [{hd:["CABLE", "TYPE", "FROM → TO", "WARNING", "STANDARD"]}] : [];
  all.forEach(x => rows.push([x.c ? x.c.tag || "" : x.lb || "PON", x.c ? dwCbLabel(x.c) : "", x.c ? `${tg(x.c.from)} → ${_dwCbTo(x.c, d, tg)}` : "", x.w.t, x.w.std || ""]));
  return {w:[0.08, 0.2, 0.12, 0.44, 0.16], rows};
}
function dwCbPonRows(d){
  const P = dwCbPon(d), rows = [];
  if(P.rows.length){
    rows.push({hd:["ONT", "PATH", "KM", "FIBRE DB", "CONNECTORS", "SPLICES", "SPLIT", "SPLITTER DB", "TOTAL DB", "CLASS", "RESULT"]});
    P.rows.forEach(r => rows.push([r.ont, r.path, r.km.toFixed(2), r.fdb.toFixed(2), `${r.pairs} × ${dwCbPar(d, "conn")}`, `${r.spl} × ${dwCbPar(d, "spl")}`, "1:" + r.split, r.sdb.toFixed(1),
      r.tot.toFixed(1), `${r.cls} ${r.min}–${r.max}`, r.warn.length ? "⚠ " + r.warn.join(" ") : `OK, ${(r.max - r.tot - r.mg).toFixed(1)} dB to spare after the ${r.mg} dB margin`]));
  }
  P.lone.forEach(it => rows.push([it.tag || "", "Not joined to an OLT by fibre", "", "", "", "", "", "", "", "", "CHECK"]));
  if(rows.length) _dwCbLines(`Fibre ${dwCbPar(d, "attSM")} dB/km at 1310 nm, connector pair ${dwCbPar(d, "conn")} dB, splice ${dwCbPar(d, "spl")} dB, splitter loss per Telcordia GR-1209 maximum. Measure every link with an OTDR and a power meter at handover.`)
    .forEach(t => rows.push(["NOTE", t, "", "", "", "", "", "", "", "", ""]));
  return {w:[0.06, 0.22, 0.04, 0.05, 0.07, 0.06, 0.04, 0.06, 0.05, 0.08, 0.27], rows};
}

// ── Sheets: PDF, preview, Excel ─────────────────────────────────────────────
if(typeof DW_MEP_SHEETS !== "undefined"){
  DW_MEP_SHEETS.cbx = {lb:"Cable schedule and accessories", table:true, ck:"Cable schedule and accessories", off:true};
  DW_MEP_SHEETS.cbk = {lb:"Cable checks",                   table:true, ck:"Cable checks", off:true};
  DW_MEP_SHEETS.fib = {lb:"Fibre cores, splicing and patching", table:true, ck:"Fibre cores, splicing and patching", off:true};
  DW_MEP_SHEETS.pon = {lb:"PON loss budget",                table:true, ck:"PON loss budget"};
}
function dwCbSheetPages(d, kind, per){
  if(kind === "cbx") return (d.cables || []).length ? dwMepChunks(dwCbSchedRows(d).rows, per) : [];
  if(kind === "cbk") return dwMepChunks(dwCbCheckRows(d).rows, per);
  if(kind === "fib") return dwMepChunks(dwCbCoreRows(d).rows, per);
  if(kind === "pon") return dwMepChunks(dwCbPonRows(d).rows, per);
  if(typeof dwGsSheetPages === "function") return dwGsSheetPages(d, kind, per);
  return [];
}
function dwCbPaint(P, d, kind, chunk, A, f){
  if(kind === "cbx") dwMepTable(P, dwCbSchedRows(d).w, chunk, A, f);
  else if(kind === "cbk") dwMepTable(P, dwCbCheckRows(d).w, chunk, A, f);
  else if(kind === "fib") dwMepTable(P, dwCbCoreRows(d).w, chunk, A, f);
  else if(kind === "pon") dwMepTable(P, dwCbPonRows(d).w, chunk, A, f);
  else if(typeof dwGsPaint === "function") dwGsPaint(P, d, kind, chunk, A, f);
}
function dwCbEmptyNote(kind){
  return {cbx:"No cables drawn yet.", cbk:"No warnings: every cable passes the length, loss, voltage-drop and type checks.",
    fib:"No fibre cables drawn yet.", pon:"No OLT joined to an ONT by fibre yet. Use the FTTH / PON tab."}[kind] || (typeof dwGsEmptyNote === "function" && dwGsEmptyNote(kind)) || "";
}
function dwCbMenuItems(d, ed){
  const out = [], n = (d.cables || []).length;
  if(n || ed) out.push({v:"cb_cat", label:"🔌 Cables, accessories and models"});
  if(n) out.push({v:"cb_cbx", label:`☰ Cable schedule and accessories (${n})`});
  const W = n ? dwCbAllChecks(d).length : 0;
  if(W) out.push({v:"cb_cbk", label:`⚠ Cable checks (${W})`});
  if((d.cables || []).some(c => dwCbFam(c.t) === "fib")) out.push({v:"cb_fib", label:"◎ Fibre cores, splicing and patching"});
  if((d.items || []).some(it => it.k === "ftth_olt")) out.push({v:"cb_pon", label:"◇ PON loss budget"});
  if(typeof dwGsMenuItems === "function") out.push(...dwGsMenuItems(d, ed));
  return out;
}
function dwCbMenuDo(v){
  if(typeof dwGsMenuDo === "function" && dwGsMenuDo(v)) return true;
  if(!/^cb_/.test(v || "")) return false;
  const k = v.slice(3);
  if(k === "cat") dwCbCatOpen(); else dwMepSheetOpen(k);
  return true;
}
// Excel sheets (after the rack sheets).
function dwCbSheets(d, sheet){
  const tg = id => { const it = (d.items || []).find(x => x.id === id); return it ? it.tag || "" : ""; };
  const S = dwCbAccAll(d);
  sheet("Accessories", "Cabling accessories (counted from each link's ends)", ["Item", "Description", "Model", "Unit", "Qty"],
    S.keys.map((k, i) => [i + 1, dwCbAccLb(k, d), _dwCbModel(d, k), dwCbAccUnit(k, d), S.tot[k]]).concat(S.note.map(n => ["", n, "", "", ""])));
  if(d.cbDet) sheet("Accessories per link", "Accessories of each link (changed by hand where marked)", ["Cable", "Type", "From", "To", "Item", "Qty", "Counted", "Changed by hand"],
    [].concat(...S.per.map(x => x.rows.filter(r => r.q > 0 || r.set).map(r => [x.c.tag || "", dwCbLabel(x.c), tg(x.c.from), _dwCbTo(x.c, d, tg), dwCbAccLb(r.k, d), r.q, r.auto || "", r.set ? "Yes" : ""]))));
  const fib = (d.cables || []).filter(c => dwCbFam(c.t) === "fib");
  sheet("Fibre links", "Fibre links: cores, connectors and loss", ["Cable", "Type", "Cores", "In use", "Connector", "Equipment side", "From", "To", "Length (m)", "Loss (dB)", "Budget (dB)", "Application", "Joints", "Service"],
    fib.map(c => { const X = dwCbLoss(c, d), F = X.F; return [c.tag || "", DW_CABLES[c.t].lb, F.n, F.u, `${F.cn}/${F.pol}`, `${F.cn2}/${F.pol2}`, tg(c.from), _dwCbTo(c, d, tg), X.ok ? Math.ceil(X.m) : "", X.ok ? dwRound(X.db, 2) : "", X.max != null ? X.max : "", DW_CB_APP[F.app].lb, F.clo || "", c.svc || ""]; }));
  const R = dwCbCoreRows(d).rows.filter(r => Array.isArray(r));
  sheet("Fibre cores", "Fibre cores, splicing and patching (TIA-598 colours)", ["Cable", "Core", "Tube", "Fibre", "From", "Port", "To", "Port", "Use", "Service"], R);
  const pw = (d.cables || []).filter(c => DW_CB_PWR[c.t]);
  sheet("Voltage drop", "Voltage drop (IEC 60364-5-52, copper at 70 °C, reactance 0.08 mΩ/m)", ["Cable", "Type", "From", "To", "Length (m)", "Load (W)", "Voltage", "Current (A)", "Drop (V)", "Drop %", "Limit %"],
    pw.map(c => { const V = dwCbVd(c, d); return V && V.ok && !V.none ? [c.tag || "", DW_CABLES[c.t].lb, tg(c.from), _dwCbTo(c, d, tg), dwRound(V.len, 1), Math.round(V.W), V.V, dwRound(V.I, 2), dwRound(V.dv, 2), dwRound(V.pct, 2), V.lim] : null; }).filter(Boolean));
  const P = dwCbPon(d);
  sheet("PON budget", "PON loss budget, OLT to ONT", ["OLT", "ONT", "Path", "Cables", "km", "Fibre dB", "Connector pairs", "Splices", "Split", "Splitter dB", "Total dB", "Margin dB", "Class", "Min dB", "Max dB", "Check"],
    P.rows.map(r => [r.olt, r.ont, r.path, r.cabs, dwRound(r.km, 3), dwRound(r.fdb, 2), r.pairs, r.spl, "1:" + r.split, dwRound(r.sdb, 1), dwRound(r.tot, 2), r.mg, r.cls, r.min, r.max, r.warn.join("; ") || "OK"]));
  const W = dwCbAllChecks(d);
  sheet("Cable checks", "Cable checks (warnings only)", ["Cable", "Type", "From", "To", "Warning", "Standard"], W.map(x => [x.c ? x.c.tag || "" : x.lb || "PON", x.c ? dwCbLabel(x.c) : "", x.c ? tg(x.c.from) : "", x.c ? _dwCbTo(x.c, d, tg) : "", x.w.t, x.w.std || ""]));
  if(typeof dwGsSheets === "function") dwGsSheets(d, sheet);
}

// ── Bill of quantities ──────────────────────────────────────────────────────
// Symbols with sizes in their name (splitters, boxes, OLT); returns true when
// it added the row itself.
function dwCbItemBoq(it, d, add){
  const K = dwKind(it.k), p = it.p || {};
  if(typeof dwGsItemBoq === "function" && dwGsItemBoq(it, d, add)) return true;
  if(!K) return false;
  if(/^ftth_(spl|fdb|fat)$/.test(it.k)){
    const r = dwCbSplitOf(it), ports = Number(p.ports) || 0, pk = {box:"box type", lgx:"LGX cassette", rack:"rack-mount 1U", bare:"bare fibre (spliced)"}[p.pk] || "";
    const lb = it.k === "ftth_spl" ? `PLC splitter ${r}${pk ? ", " + pk : ""}, ${p.cn || "SC"}/${p.pol || "APC"}` : `${K.lb}${ports ? " " + ports + "-port" : ""}${r ? ", with " + r + " splitter" : ""}`;
    add(it.k + "|" + lb + "|" + (p.m || ""), ["", lb, p.m || "", DW_SYS.ftth.lb, "No.", 1]);
    return true;
  }
  if(it.k === "ftth_olt"){
    const lb = `OLT${p.pon ? ", " + p.pon + " PON ports" : ""}, ${(DW_CB_PONCLS[p.cls] || DW_CB_PONCLS["B+"]).lb}`;
    add("ftth_olt|" + lb + "|" + (p.m || ""), ["", lb, p.m || "", DW_SYS.ftth.lb, "No.", 1]);
    return true;
  }
  if(K.cam && p.brk){
    add(it.k + "|" + (p.m || ""), ["", K.lb, p.m || "", DW_SYS[K.sys].lb, "No.", 1]);
    const B = {wall:"Wall bracket", pole:"Pole-mount adaptor with band clamps", corner:"Corner bracket", pend:"Ceiling pendant mount", para:"Parapet mount", jb:"Junction box (no bracket)"}[p.brk];
    if(B) add("brk|" + p.brk + "|" + (p.brkm || ""), ["", `Camera ${B.toLowerCase()}`, p.brkm || "", DW_SYS.cctv.lb, "No.", 1]);
    return true;
  }
  return false;
}
// Cable accessories, after the cables.
function dwCbBoq(d, add){
  const S = dwCbAccAll(d);
  S.keys.forEach(k => add("acc|" + k, ["", dwCbAccLb(k, d), _dwCbModel(d, k), "Cabling accessories", dwCbAccUnit(k, d), S.tot[k]]));
  if(typeof dwGsBoq === "function") dwGsBoq(d, add);
}

// ════════════════════════════════════════════════════════════════════════════
//  EDITOR
// ════════════════════════════════════════════════════════════════════════════
// The cable tool: the system, then its cables.
function dwCbHintSel(){
  const E = _dwE, d = E.d;
  if(!E.cbSys || !DW_SYS[E.cbSys]) E.cbSys = E.palSys && dwCbTypesFor(E.palSys, d).length ? E.palSys : "net";
  let L = E.cbAll ? _dwCbAllTypes(d) : dwCbTypesFor(E.cbSys, d);
  if(!E.cableType || !DW_CABLES[E.cableType]) E.cableType = _dwCbDefFor(E.cbSys, d);
  if(L.indexOf(E.cableType) < 0) L = [E.cableType].concat(L);
  const sys = DW_SYS_ORDER.filter(s => dwCbTypesFor(s, d).length);
  return `<select aria-label="System" onchange="dwCbHintSys(this.value)">${sys.map(s => `<option value="${s}" ${s === E.cbSys ? "selected" : ""}>${_dwEsc(DW_SYS[s].lb)}</option>`).join("")}</select>
    <select aria-label="Cable" onchange="dwCbHintType(this.value)">${_dwCbOpts(L, E.cableType)}${E.cbAll ? "" : `<option value="_all">All cables…</option>`}</select>`;
}
window.dwCbHintSys = function(s){
  const E = _dwE; if(!E || !DW_SYS[s]) return;
  E.cbSys = s; E.cbAll = false;
  if(dwCbTypesFor(s, E.d).indexOf(E.cableType) < 0) E.cableType = _dwCbDefFor(s, E.d);
  dwEdModeHint(); dwEdRenderTmp();
};
window.dwCbHintType = function(v){
  const E = _dwE; if(!E) return;
  if(v === "_all"){ E.cbAll = true; dwEdModeHint(); return; }
  if(DW_CABLES[v]) E.cableType = v;
  dwEdRenderTmp();
};
// A new cable starts on a device: offer that device's system.
function dwCbOnStart(it){
  const E = _dwE; if(!E) return;
  const K = it && dwKind(it.k);
  if(K && !K.rack && !K.pole && it.k !== "net_cab"){
    E.cbSys = K.sys; E.cbAll = false;
    if(!E.cableType || dwCbTypesFor(K.sys, E.d).indexOf(E.cableType) < 0) E.cableType = _dwCbDefFor(K.sys, E.d);
  } else if(!E.cableType){
    E.cbSys = E.cbSys || "net"; E.cableType = _dwCbDefFor(E.cbSys, E.d);
  }
}
// A cable was just drawn: remember its system; returns a warning for the hint.
function dwCbOnNew(c, d){
  const E = _dwE;
  if(E && E.cbSys && DW_SYS[E.cbSys]) c.sys = E.cbSys;
  const W = dwCbChecks(c, d);
  return W.length ? " ⚠ " + W[0].t : "";
}
// Cable type list in the properties.
function dwCbTypeSel(c){
  const E = _dwE, d = E.d, sys = dwCbSysOf(c, d);
  let L = E.cbAllP ? _dwCbAllTypes(d) : dwCbTypesFor(sys, d);
  if(L.indexOf(c.t) < 0) L = [c.t].concat(L);
  if(!E.canEdit) return `<select disabled><option>${_dwEsc((DW_CABLES[c.t] || DW_CABLES.cat6).lb)}</option></select>`;
  return `<select onchange="if(this.value==='_all'){_dwE.cbAllP=true;dwEdPanel();}else dwSetP('t',this.value,0,1)">${_dwCbOpts(L, c.t)}${E.cbAllP ? "" : `<option value="_all">All cables…</option>`}</select>`;
}
// The extra parts of a cable's panel: fibre, power, accessories, checks.
function dwCbCableHTML(c){
  const E = _dwE, d = E.d, ed = E.canEdit, fam = dwCbFam(c.t), parts = [];
  const num = (f, v, ph) => _dwInp(f, v, "number", ph != null && ph !== "" ? `placeholder="${_dwEsc(ph)}"` : "");
  const sysOpts = DW_SYS_ORDER.filter(s => dwCbTypesFor(s, d).length).map(s => [s, DW_SYS[s].lb]);
  parts.push(`<div class="dw-grid2">${_dwFld("System", _dwSel("sys", dwCbSysOf(c, d), sysOpts, true))}${_dwFld("Model / part no.", _dwInp("m", c.m, "text", `placeholder="${_dwEsc(_dwCbModel(d, dwCbBoqKey(c)) || "e.g. maker and code")}"`))}${(DW_CABLES[c.t] || {}).pipe ? "" : _dwFld("Cables in this line", num("nq", c.nq, 1))}</div>`);
  if(fam === "fib"){
    const F = dwCbFib(c, d), X = dwCbLoss(c, d);
    const cores = DW_CB_CORES.slice(); if(cores.indexOf(F.n) < 0) cores.push(F.n);
    parts.push(`<div class="dw-sh">Fibre</div><div class="dw-grid2">
      ${_dwFld("Cores", _dwSel("fc", F.n, cores.sort((a, b) => a - b).map(n => [n, _dwCbCoreLb(n)]), true))}${_dwFld("Cores in use", num("fu", c.fu, Math.min(F.n, 2)))}
      ${F.con === "mpo" ? "" : _dwFld("Connector", _dwSel("cn", F.cn, DW_CB_CONN.filter(x => x !== "MPO").map(x => [x, x]), true))}${_dwFld("Polish", _dwSel("pol", F.pol, [["UPC", "UPC (blue)"], ["APC", "APC (green, 8°)"]], true))}
      ${_dwFld("Equipment side", _dwSel("cn2", F.cn2, DW_CB_CONN.filter(x => x !== "MPO").map(x => [x, x]), true))}${_dwFld("Equipment polish", _dwSel("pol2", F.pol2, [["UPC", "UPC"], ["APC", "APC"]], true))}
      ${_dwFld("Joints on the way", num("clo", c.clo, 0))}${_dwFld("Application", _dwSel("app", F.app, Object.keys(DW_CB_APP).filter(k => !(DW_CB_APP[k].mm && F.sm) && !(DW_CB_APP[k].sm && !F.sm)).map(k => [k, DW_CB_APP[k].lb]), true))}
      ${F.app === "own" ? _dwFld("Budget (dB)", num("bud", c.bud, "")) : ""}${_dwFld("Service", _dwInp("svc", c.svc, "text", `placeholder="e.g. CCTV uplink pole P05"`))}</div>
      ${X && X.ok ? `<div class="dw-kv"><div><span>Length</span><b>${dwFmtLen(X.m)} m</b></div><div><span>Fibre</span><b>${(X.km * X.att).toFixed(2)} dB</b></div><div><span>Joints</span><b>${X.pairs} + ${X.splices}</b></div><div><span>Loss</span><b>${X.db.toFixed(2)}${X.max != null ? " / " + X.max : ""} dB</b></div></div>`
        : `<div class="dw-note">Calibrate the drawing to see the loss.</div>`}
      <div class="dw-note">${_dwCbCoreLb(F.n)} ${F.m}. Connectors: ${F.cn}/${F.pol}${F.pol === "APC" ? " (green)" : " (blue)"} at the panels, ${F.cn2}/${F.pol2} to the equipment. Joints: ${X && X.ok ? X.pairs + " connector pairs and " + X.splices + " splices" : "—"}.</div>`);
  }
  if(fam === "cu"){      // v353: what the finished link is
    const T = DW_CABLES[c.t], K = DW_CB_CAT[T.cu], jc = dwCbJc(c), Q = K && dwCbLinkOf(T.cu, jc), A8 = K && K.hi && K.rj === "8";
    if(K) parts.push(`<div class="dw-sh">Copper link</div>${K.hi ? `<div class="dw-grid2">${_dwFld("Connectors at both ends", _dwSel("jc", jc, [["", `RJ45, ${A8 ? "Cat8.1" : "Cat6A"} shielded`]].concat(Object.keys(DW_CB_JC).map(k => [k, DW_CB_JC[k][0]])), true), "w")}</div>` : ""}
      <div class="dw-kv dw-kv3"><div><span>Cable</span><b>Cat${_dwEsc(T.cu)}</b></div><div><span>Link</span><b>${Q.cls}</b></div><div><span>Up to</span><b>${Q.mhz} MHz</b></div></div>
      <div class="dw-note">${K.hi && !jc ? A8 ? "With RJ45 jacks the link is Class I. Class II needs GG45, ARJ45 or TERA at both ends. " : `Cat${_dwEsc(T.cu)} has no RJ45 of its own: with shielded RJ45 jacks the link is Class EA, as Cat6A. ${K.cls} needs GG45, ARJ45 or TERA at both ends. ` : jc === "t" ? "A TERA jack takes no RJ45 plug: the cords have TERA at one end and RJ45 at the other. " : jc === "g" ? "A GG45 jack also takes an RJ45 plug, and works as Cat6A then. " : ""}Ethernet: ${Q.sp}.</div>`);
  }
  if(DW_CB_PWR[c.t]){
    const V = dwCbVd(c, d);
    parts.push(`<div class="dw-sh">Voltage drop</div><div class="dw-grid2">
      ${_dwFld("Load (W)", num("ld", c.ld, V && V.W && !c.ld ? Math.round(V.W) + " (from " + (V.src || "device") + ")" : ""))}${_dwFld("Voltage (V)", num("v", c.v, DW_CB_PWR[c.t][2] === 3 ? 400 : 230))}
      ${_dwFld("Power factor", num("pf", c.pf, 0.9))}${_dwFld("Limit (%)", num("vlim", c.vlim, dwCbPar(d, "vlim")))}</div>
      ${V && V.ok && !V.none ? `<div class="dw-kv"><div><span>Current</span><b>${V.I.toFixed(1)} A</b></div><div><span>Drop</span><b>${V.dv.toFixed(1)} V</b></div><div><span>Drop</span><b>${V.pct.toFixed(2)} %</b></div><div><span>Limit</span><b>${V.lim} %</b></div></div>`
        : `<div class="dw-note">${V && !V.ok ? "Calibrate the drawing to work out the drop." : "Enter the load, or feed the device from a board, to work out the drop."}</div>`}`);
  }
  // accessories
  const A = dwCbAcc(c, d), add = [["", "+ Add an item…"]].concat(Object.keys(DW_CB_OPT).map(k => ["opt|" + k, DW_CB_OPT[k]]), (d.catX || []).map(x => ["x|" + x.id, x.lb || "My item"]));
  const rows = A.rows.map(r => `<div class="dw-acc"><input type="number" inputmode="numeric" step="1" min="0" aria-label="Quantity" value="${r.q}" ${ed ? `onchange="dwSetP(${jsArg("acc." + r.k)},this.value,1,1)"` : "disabled"}>
    <span>${_dwEsc(dwCbAccLb(r.k, d))}${r.set ? ` <em>${r.auto ? "counted " + r.auto : "added by hand"}</em>` : ""}</span>${r.set && ed ? `<button type="button" class="dw-x sm" aria-label="${r.auto ? "Back to the count" : "Remove"}" onclick="dwSetP(${jsArg("acc." + r.k)},'',1,1)">${r.auto ? "↺" : "✕"}</button>` : ""}</div>`).join("");
  parts.push(`<div class="dw-sh">Accessories of this link</div>${rows || `<div class="dw-note">Nothing counted — join both ends to devices, panels or racks.</div>`}
    ${ed ? `<select onchange="if(this.value)dwSetP('acc.'+this.value,1,1,1)">${add.map(o => `<option value="${_dwEsc(o[0])}">${_dwEsc(o[1])}</option>`).join("")}</select>` : ""}
    <div class="dw-note">Counted from what is at each end; change any number. Panels and faceplates are summed per rack or outlet in the bill of quantities.</div>`);
  const W = dwCbChecks(c, d);
  if(W.length) parts.push(`<div class="dw-warn">${W.map(w => "⚠ " + _dwEsc(w.t) + (w.std ? ` <em>(${_dwEsc(w.std)})</em>` : "")).join("<br>")}</div>`);
  return `<div class="dw-sec">${parts.join("")}</div>`;
}
// Symbol panels: FTTH settings, camera bracket.
function dwCbItemHTML(it){
  const E = _dwE, K = dwKind(it.k), p = it.p || {}, g = [];
  if(!K) return "";
  if(it.k === "ftth_olt"){
    g.push(_dwFld("Optical class", _dwSel("p.cls", DW_CB_PONCLS[p.cls] ? p.cls : "B+", Object.keys(DW_CB_PONCLS).map(k => [k, DW_CB_PONCLS[k].lb]), true)));
    g.push(_dwFld("PON ports", _dwInp("p.pon", p.pon, "number", `placeholder="e.g. 8 or 16"`)));
  }
  if(/^ftth_(spl|fdb|fat)$/.test(it.k)){
    const r = dwCbSplitOf(it);
    g.push(_dwFld(it.k === "ftth_spl" ? "Split ratio" : "Splitter inside", _dwSel("p.ratio", r || "", (it.k === "ftth_spl" ? [] : [["", "None"]]).concat(Object.keys(DW_CB_SPL).map(k => [k, `${k} (${DW_CB_SPL[k]} dB)`])), true)));
    if(it.k !== "ftth_spl") g.push(_dwFld("Ports", _dwSel("p.ports", p.ports || "", [["", "—"], [8, "8"], [12, "12"], [16, "16"], [24, "24"], [32, "32"], [48, "48"]])));
    else g.push(_dwFld("Package", _dwSel("p.pk", p.pk || "box", [["box", "Box type"], ["lgx", "LGX cassette"], ["rack", "Rack-mount 1U"], ["bare", "Bare fibre (spliced)"]])));
    g.push(_dwFld("Connector", _dwSel("p.cn", p.cn || "SC", ["SC", "LC", "FC"].map(x => [x, x]))) + _dwFld("Polish", _dwSel("p.pol", p.pol || "APC", [["APC", "APC"], ["UPC", "UPC"]])));
  }
  if(K.cam){
    g.push(_dwFld("Bracket", _dwSel("p.brk", p.brk || "", [["", "— not listed"], ["wall", "Wall bracket"], ["pole", "Pole-mount adaptor"], ["corner", "Corner bracket"], ["pend", "Ceiling pendant"], ["para", "Parapet mount"], ["jb", "Junction box only"]], true)));
    if(p.brk) g.push(_dwFld("Bracket model", _dwInp("p.brkm", p.brkm, "text")));
  }
  const extra = typeof dwGsItemHTML === "function" ? dwGsItemHTML(it) : "";
  if(!g.length) return extra;
  const head = K.cam ? "Mounting" : "FTTH";
  return `<div class="dw-sec"><div class="dw-sh">${head}</div><div class="dw-grid2">${g.join("")}</div></div>${extra}`;
}
function dwCbZoneHTML(z){ return typeof dwGsZoneHTML === "function" ? dwGsZoneHTML(z) : ""; }
// After a field changes (any selection).
function dwCbOnSet(f, obj, val){
  if(obj && obj.pts && obj.t != null && DW_CABLES[obj.t] && (f === "t" || f === "sys")){
    if(f === "t"){
      const was = obj._fam || null, now = dwCbFam(obj.t);
      ["fc", "fu", "cn", "pol", "cn2", "pol2", "app", "bud"].forEach(k => { if(now !== "fib") delete obj[k]; });
      if(obj.jc && !dwCbJc(obj)) delete obj.jc;      // v353
      if(now !== "pwr"){ delete obj.ld; delete obj.v; delete obj.pf; delete obj.vlim; }
      if(obj.acc){ Object.keys(obj.acc).forEach(k => { if(!/^(opt|x)\|/.test(k)) delete obj.acc[k]; }); if(!Object.keys(obj.acc).length) delete obj.acc; }
      delete obj._fam; void was;
    }
  }
  // v342: a vertical length typed by hand (3 m is what a new cable starts with), and a
  // switch or port typed over the one written from the patching
  if(obj && obj.pts && f === "vert"){ if(obj.vert != null) obj.vt = 1; else delete obj.vt; }
  if(obj && obj.p && (f === "p.sw" || f === "p.port")) delete obj.p.swa;
  if(obj && obj.acc && /^acc\./.test(f) && !Object.keys(obj.acc).length) delete obj.acc;
  if(obj && obj.pts && f === "fu" && obj.fu != null && obj.fu < 0) delete obj.fu;
  // v347: a circuit typed in small letters is the same circuit ("l1" and "L1" were two); a board fed from one here is not
  // fed from another floor too (the warning stayed and its field was gone)
  if(obj && obj.p && /^p\.(cct2?|fcct)$/.test(f)){ const k = f.slice(2); if(typeof obj.p[k] === "string") obj.p[k] = obj.p[k].toUpperCase(); }
  if(obj && obj.p && f === "p.fed" && val) delete obj.p.fedTag;
  if(obj && obj.p && f === "p.nvr" && /^Q:[^:]+:#/.test(val || "") && _dwE && typeof _dwrkIds === "function") _dwrkIds(_dwE.d, String(val).split(":")[1]);      // a recorder of a rack from before v307: by its id, not its place
  // and a run made another kind of containment takes a size of that kind (a 150 mm tray became a conduit of 150 mm)
  if(obj && obj.pts && f === "t" && typeof DW_TRAY !== "undefined" && DW_TRAY[obj.t]){
    const T = DW_TRAY[obj.t], cd = obj.t === "conduit";
    if(!(cd ? T.D : T.W).includes(Number(obj.w) || 0)) obj.w = T.dw;
    if(cd) delete obj.h; else if(!T.H.includes(Number(obj.h) || 0)) obj.h = T.dh;
  }
  if(typeof dwGsOnSet === "function") dwGsOnSet(f, obj, val);
}
function dwCbOnItemDelete(d, id){ if(typeof dwGsOnItemDelete === "function") dwGsOnItemDelete(d, id); }

// ── Catalogue: models and names, kept in this drawing ───────────────────────
window.dwCbCatOpen = function(){
  const E = _dwE; if(!E) return;
  const d = E.d, ed = E.canEdit, S = dwCbAccAll(d), cat = d.cat || {};
  const inp = (k, f, v, ph) => `<input value="${_dwEsc(v || "")}"${ph ? ` placeholder="${_dwEsc(ph)}"` : ""} ${ed ? `onchange="dwCbCatSet(${jsArg(k)},${jsArg(f)},this.value)"` : "disabled"}>`;
  const cabs = {};
  (d.cables || []).forEach(c => { const k = dwCbBoqKey(c), L = dwCableLen(c, d); cabs[k] = cabs[k] || {lb:dwCbLabel(c), m:0}; cabs[k].m += L.ok ? L.total * dwCbNq(c) : 0; });
  const cabRows = Object.keys(cabs).map(k => `<div class="dw-cat"><div class="dw-cat-l"><b>${_dwEsc(cabs[k].lb)}</b>${cabs[k].m ? ` · ${Math.ceil(cabs[k].m)} m` : ""}</div><div class="dw-cat-r">${inp(k, "m", (cat[k] || {}).m, "Model / part no.")}</div></div>`).join("");
  const accRows = S.keys.map(k => `<div class="dw-cat"><div class="dw-cat-l"><b>${S.tot[k]} ×</b>${inp(k, "lb", (cat[k] || {}).lb, dwCbAccLb(k, Object.assign({}, d, {cat:{}})))}</div><div class="dw-cat-r">${inp(k, "m", (cat[k] || {}).m, "Model / part no.")}</div></div>`).join("");
  const own = (d.catX || []).map(x => `<div class="dw-cat"><div class="dw-cat-l">${inp("x|" + x.id, "xlb", x.lb, "Name")}</div><div class="dw-cat-r">${inp("x|" + x.id, "xu", x.u, "Unit (No., m, set)")}${inp("x|" + x.id, "m", (cat["x|" + x.id] || {}).m, "Model")}${ed ? `<button type="button" class="dw-x sm" aria-label="Remove" onclick="dwCbCatDel('x',${jsArg(x.id)})">✕</button>` : ""}</div></div>`).join("");
  const sysOpts = DW_SYS_ORDER.map(s => `<option value="${s}">${_dwEsc(DW_SYS[s].lb)}</option>`).join("");
  const ownCab = (d.cbX || []).map(x => `<div class="dw-cat"><div class="dw-cat-l">${inp("cx|" + x.id, "lb", x.lb, "Cable name and size")}</div><div class="dw-cat-r">
    <select ${ed ? `onchange="dwCbCatSet(${jsArg("cx|" + x.id)},'sys',this.value)"` : "disabled"}><option value="">Any system</option>${DW_SYS_ORDER.map(s => `<option value="${s}" ${x.sys === s ? "selected" : ""}>${_dwEsc(DW_SYS[s].lb)}</option>`).join("")}</select>
    <select ${ed ? `onchange="dwCbCatSet(${jsArg("cx|" + x.id)},'fam',this.value)"` : "disabled"}>${[["oth", "Other"], ["cu", "Copper data"], ["fib", "Fibre"], ["fr", "Fire-resistant"]].map(o => `<option value="${o[0]}" ${(x.fam || "oth") === o[0] ? "selected" : ""}>${o[1]}</option>`).join("")}</select>
    ${x.fam === "cu" ? `<select aria-label="Category" ${ed ? `onchange="dwCbCatSet(${jsArg("cx|" + x.id)},'cat',this.value)"` : "disabled"}>${Object.keys(DW_CB_CAT).map(k => `<option value="${k}" ${(x.cat || "6") === k ? "selected" : ""}>Cat${k}</option>`).join("")}</select><select aria-label="Screen" ${ed ? `onchange="dwCbCatSet(${jsArg("cx|" + x.id)},'sh',this.value)"` : "disabled"}><option value="">Unscreened</option><option value="1" ${x.sh ? "selected" : ""}>Screened</option></select>` : ""}
    ${inp("cx|" + x.id, "od", x.od, "Ø mm")}${ed ? `<button type="button" class="dw-x sm" aria-label="Remove" onclick="dwCbCatDel('cx',${jsArg(x.id)})">✕</button>` : ""}</div></div>`).join("");
  const par = Object.keys(DW_CB_PAR).map(k => _dwFld(DW_CB_PARLB[k], `<input type="number" step="any" value="${_dwEsc(d.cbPar && d.cbPar[k] != null ? d.cbPar[k] : "")}" placeholder="${DW_CB_PAR[k]}" ${ed ? `onchange="dwCbCatSet('par',${jsArg(k)},this.value)"` : "disabled"}>`)).join("");
  void sysOpts;
  dwSheet(`${dwSheetHead("Cables, accessories and models", "Kept in this drawing")}
  <div class="dw-body dw-rack">
    <label class="dw-tg"><input type="checkbox" ${d.cbDet ? "checked" : ""} ${ed ? `onchange="dwCbCatSet('det','',this.checked)"` : "disabled"}><span>List the accessories of each link on the cable schedule<em>off: only the totals, in the bill of quantities</em></span></label>
    <div class="dw-sh">Cables on this drawing</div>${cabRows || `<div class="dw-note">No cables yet.</div>`}
    <div class="dw-sh">Accessories (counted)</div>${accRows || `<div class="dw-note">Nothing counted yet — join cables to devices, panels or racks.</div>`}
    ${S.note.length ? `<div class="dw-note">${S.note.map(_dwEsc).join("<br>")}</div>` : ""}
    <div class="dw-sh">My own items</div>${own || `<div class="dw-note">None. Add an item, then add it to a link from the link's panel.</div>`}
    ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCbCatAdd('x')">+ Add my own item</button>` : ""}
    <div class="dw-sh">My own cable types</div>${ownCab || `<div class="dw-note">None. A cable type you add here shows in its system's list while drawing.</div>`}
    ${ed ? `<button type="button" class="btn btn-sm btn-secondary" onclick="dwCbCatAdd('cx')">+ Add a cable type</button>` : ""}
    <div class="dw-sh">Values used by the checks</div><div class="dw-grid2">${par}</div>
    <div class="dw-note">Empty fields use the standard value shown. Models and names stay with this drawing and print in the bill of quantities.</div>
  </div><div class="dw-ft"><button class="btn btn-primary" onclick="dwSheetClose()">Done</button></div>`, {wide:true});
};
window.dwCbCatSet = function(k, f, v){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d, s = typeof v === "string" ? v.trim() : v;
  dwEdBegin();
  if(k === "det") d.cbDet = !!v;
  else if(k === "par"){
    d.cbPar = d.cbPar || {};
    const n = parseFloat(String(s).replace(",", "."));
    if(s === "" || !isFinite(n) || n < 0) delete d.cbPar[f]; else d.cbPar[f] = n;
    if(!Object.keys(d.cbPar).length) delete d.cbPar;
  } else if(/^x\|/.test(k) && (f === "xlb" || f === "xu")){
    const X = (d.catX || []).find(q => q.id === k.slice(2));
    if(X){ if(f === "xlb") X.lb = s || "My item"; else X.u = s || "No."; }
  } else if(/^cx\|/.test(k)){
    const X = (d.cbX || []).find(q => q.id === k.slice(3));
    if(X){ if(f === "od"){ const n = parseFloat(_digitsAscii(s).replace(",", ".")); if(n > 0 && n < 200) X.od = n; else delete X.od; } else if(s) X[f] = s; else delete X[f]; dwCbReg(d); }
  } else {
    d.cat = d.cat || {};
    const o = d.cat[k] = d.cat[k] || {};
    if(s) o[f] = s; else delete o[f];
    if(!Object.keys(o).length) delete d.cat[k];
    if(!Object.keys(d.cat).length) delete d.cat;
  }
  dwEdChanged();
  dwCbCatOpen();
};
window.dwCbCatAdd = function(kind){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d;
  dwEdBegin();
  if(kind === "x"){ d.catX = d.catX || []; d.catX.push({id:dwId("a"), lb:"My item", u:"No."}); }
  else { d.cbX = d.cbX || []; d.cbX.push({id:dwId("k"), lb:"My cable", sys:E.cbSys || "", fam:"oth", c:"#607D8B"}); dwCbReg(d); }
  dwEdChanged();
  dwCbCatOpen();
};
window.dwCbCatDel = function(kind, id){
  const E = _dwE; if(!E || !E.canEdit) return;
  const d = E.d;
  dwEdBegin();
  if(kind === "x"){ d.catX = (d.catX || []).filter(q => q.id !== id); if(!d.catX.length) delete d.catX; if(d.cat) delete d.cat["x|" + id];
    (d.cables || []).forEach(c => { if(c.acc && c.acc["x|" + id] != null){ delete c.acc["x|" + id]; if(!Object.keys(c.acc).length) delete c.acc; } }); }      // v347: "My item (removed)" stayed in the bill of quantities
  else {
    const used = (d.cables || []).some(c => c.t === "x_" + id);
    if(used){ E.undo.pop(); toast("A cable on the drawing uses this type — change that cable first"); return dwCbCatOpen(); }
    d.cbX = (d.cbX || []).filter(q => q.id !== id); if(!d.cbX.length) delete d.cbX;
  }
  dwEdChanged();
  dwCbCatOpen();
};
// The last function of this file: the Drawings part is loaded when the
// function after it in APP_PARTS exists.
function _dwCbReady(){ return true; }
Object.assign(window, {dwCbCatOpen:window.dwCbCatOpen, dwCbCatSet:window.dwCbCatSet, dwCbCatAdd:window.dwCbCatAdd, dwCbCatDel:window.dwCbCatDel, dwCbHintSys:window.dwCbHintSys, dwCbHintType:window.dwCbHintType});
