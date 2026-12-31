// ═══════════════════════════════════════════════════════════════════════════
//  48-qhse.js  (v315)
//  QHSE / ISO records — the evidence an ISO 9001 / 14001 / 45001 auditor asks
//  for on an installation contract, kept where the work is already recorded.
//
//  Operations & QC: requirements and approvals, material receiving,
//  installation inspection, inspection & test plan, test & commissioning,
//  cable tests, the calibration register, change requests, non-conformance /
//  defect reports, the punch list and the handover certificate.
//  HSE: permits to work, risk assessments, method statements, toolbox talks,
//  emergency response plans, emergency drills, site and equipment
//  inspections, environmental and occupational monitoring, HSE incidents and
//  near misses, and installation waste.
//
//  One collection holds every record (`qhse`, rules v70), each with its kind.
//  A record moves draft → submitted → approved (closed). Only a holder of
//  "QHSE approve" may approve, close, reopen or delete; an approved record is
//  read-only to everyone else. Attachments (a client's permit, a calibration
//  certificate, a tester's report, a waste receipt) are stored in chunks in
//  `qhseFiles`, exactly as drawing files are.
//
//  Loads with its companion 49-qhse-pack.js (audit pack, evidence dashboard,
//  Word .docx writer) the first time the QHSE tab is opened.
// ═══════════════════════════════════════════════════════════════════════════

// ── The auditor's list, in the order it was written ─────────────────────────
const QH_ITEMS = [
  {k:"Q1", g:"qc",  lb:"Project requirements and approvals", kinds:["req"]},
  {k:"Q2", g:"qc",  lb:"Equipment receipt and installation", kinds:["rcv","ins"]},
  {k:"Q3", g:"qc",  lb:"Testing and commissioning",          kinds:["itp","sat","cbt","cal"]},
  {k:"Q4", g:"qc",  lb:"Changes and defects",                kinds:["chg","ncr","snag"]},
  {k:"Q5", g:"qc",  lb:"Handover",                           kinds:["hnd"]},
  {k:"H1", g:"hse", lb:"Work permits and safe-work controls", kinds:["ptw","ra","ms","tbt"]},
  {k:"H2", g:"hse", lb:"Emergency plans",                    kinds:["erp"]},
  {k:"H3", g:"hse", lb:"Emergency drills",                   kinds:["drl"]},
  {k:"H4", g:"hse", lb:"Site and equipment inspections",     kinds:["insp"]},
  {k:"H5", g:"hse", lb:"Environmental and occupational monitoring", kinds:["mon"]},
  {k:"H6", g:"hse", lb:"Incidents and near misses",          kinds:["hinc"]},
  {k:"H7", g:"hse", lb:"Installation waste",                 kinds:["wst"]},
];

const QH_RESULT = [["pass","Pass"],["fail","Fail"],["na","N/A"]];
const QH_YESNO  = [["yes","Yes"],["no","No"],["na","N/A"]];
const QH_ACT_ST = [["open","Open"],["done","Done"]];

const QH_PTW_TYPES = {
  wah:  {lb:"Work at height", pre:["Scaffold or MEWP inspected and tagged","Harness and lanyard inspected","Anchor point confirmed","Area below barricaded","Tools tethered","Weather checked (wind, rain)","Rescue plan in place"]},
  elec: {lb:"Electrical work", pre:["Isolation point identified","Lock-out / tag-out applied","Absence of voltage tested","Insulated tools and gloves in use","Adjacent live parts shrouded","Earthing applied where required"]},
  hot:  {lb:"Hot work", pre:["Combustibles removed or covered (10 m)","Fire extinguisher at the work point","Fire watch assigned (during and 30 min after)","Smoke detectors in the area isolated with permission","Gas test done where required"]},
  rest: {lb:"Restricted area (data centre, plant room)", pre:["Site or customer authorisation obtained","Escort assigned","Access log signed","Room rules briefed to the team"]},
  conf: {lb:"Confined space", pre:["Gas test (O2, LEL, H2S, CO) recorded","Ventilation in place","Attendant at the entry","Rescue equipment ready","Communication method agreed"]},
  gen:  {lb:"General work", pre:["Work area barricaded and signed","PPE checked","Tools and leads inspected","Housekeeping arranged"]},
};
const QH_INSP_TYPES = {
  ext:   {lb:"Fire extinguisher", pre:["Accessible and visible","Pressure gauge in the green","Safety pin and tamper seal intact","No damage, corrosion or leakage","Service label within date","Correct type for the risk"]},
  hose:  {lb:"Hose reel", pre:["Accessible, nothing blocking it","Hose not damaged or perished","Nozzle present and works","Valve operates freely","No leaks when tested","Service label within date"]},
  smoke: {lb:"Smoke detector", pre:["Detector clean and undamaged","Tested with smoke or test gas, alarm received","LED indication normal","Not covered or obstructed","Panel shows no fault for the zone"]},
  route: {lb:"Stairs and escape routes", pre:["Escape routes clear of obstruction","Exit doors open easily","Exit signs lit and visible","Emergency lighting works","Stair treads and handrails sound","Assembly point sign in place"]},
  ladder:{lb:"Ladder", pre:["Stiles not bent or cracked","Rungs or steps secure and clean","Feet present and in good condition","Locking bars work (step ladder)","Rating label legible","Inspection tag in date"]},
  rpe:   {lb:"Respiratory protection (RPE)", pre:["Correct type for the hazard","Face-fit tested for the user","Straps and valves intact","Filters within date","Clean and stored properly"]},
  fak:   {lb:"First-aid kit", pre:["Kit present and sealed","Contents complete against the list","Items within expiry date","Trained first aider named","Eye wash available where needed"]},
  site:  {lb:"General site inspection", pre:["Housekeeping acceptable","Barriers and signs in place","Tools and leads in good condition","PPE worn by everyone","Materials stored safely","Waste segregated"]},
};
const QH_MON_PARAMS = {
  noise:{lb:"Noise", unit:"dB(A)", dir:"max"},
  dust: {lb:"Dust", unit:"mg/m³", dir:"max"},
  lux:  {lb:"Lighting", unit:"lux", dir:"min"},
  temp: {lb:"Temperature", unit:"°C", dir:"max"},
  other:{lb:"Other", unit:"", dir:"max"},
};
const QH_HND_PRE = ["As-built drawings issued","Test and commissioning records issued","O&M manuals issued","Warranty certificates issued",
  "Training delivered","Spare parts handed over","Passwords and licences handed over","Punch list closed or agreed","Site cleaned and waste removed"];
const QH_ITP_PRE = [
  ["Material receiving inspection","Approved submittal, delivery note","R","QC engineer","Material receiving record"],
  ["Installation inspection","Approved drawings, maker's instructions","W","Site engineer","Installation inspection record"],
  ["Cable testing","TIA-568 / ISO 11801, maker's instructions","W","Site engineer","Cable test record + tester report"],
  ["Pre-commissioning checks","Maker's instructions","S","Site engineer","Test & commissioning record"],
  ["Site acceptance test (SAT)","Approved test procedure","H","Project manager","SAT record signed by the client"],
  ["Handover","Contract requirements","H","Project manager","Handover certificate"],
];
const QH_ERP_TEXT = "1. Anyone who discovers an emergency raises the alarm and calls the emergency number.\n"
  + "2. Stop work, make equipment safe if it can be done without risk, and leave by the nearest safe route.\n"
  + "3. Go to the assembly point. The supervisor takes a head count against the sign-in list.\n"
  + "4. Nobody goes back in until the emergency services or the site manager say it is safe.\n"
  + "5. First aid is given only by trained first aiders; serious injuries go to the nearest hospital.\n"
  + "6. The supervisor records the event as an HSE incident the same day.";
const QH_ERP_CONTACTS = ["Emergency services","Site HSE officer","Project manager","Client contact","Nearest hospital"];

function _qhOpts(o){ return Object.keys(o).map(k => [k, o[k].lb]); }

// ── Record kinds ───────────────────────────────────────────────────────────
// f: fields · tb: tables · ph: photos · fi: files · sg: signatures
// st: words for each status where the generic ones read wrong (a permit is
// "issued", then "closed out").
const QH_KINDS = {
  // ── Operations & QC ──
  req:{g:"qc", ic:"\u{1F4CB}", lb:"Requirements & approvals register", pre:"REQ", doc:"REQUIREMENTS AND APPROVALS", clause:"ISO 9001:2015 8.2 · 8.3",
    tph:"e.g. Contract requirements and submittals — Building A",
    f:[{k:"client",lb:"Client"},{k:"contract",lb:"Contract / PO reference"},
       {k:"scope",lb:"Scope of work",t:"area",full:1},{k:"standards",lb:"Standards and specifications that apply",t:"area",full:1}],
    tb:[{k:"items",lb:"Requirements, submittals and approvals",add:"+ Add requirement",cols:[
      {k:"item",lb:"Requirement / submittal"},{k:"type",lb:"Type",t:"sel",o:[["req","Requirement"],["mat","Material submittal"],["shop","Shop drawing"],["ms","Method statement"],["other","Other"]]},
      {k:"source",lb:"Source (contract, spec, drawing, letter)"},{k:"ref",lb:"Approval ref."},{k:"by",lb:"Approved by"},{k:"date",lb:"Date",t:"date"},
      {k:"status",lb:"Status",t:"sel",o:[["pending","Pending"],["approved","Approved"],["comments","Approved with comments"],["rejected","Rejected"]]}]}],
    fi:1, sg:[["prep","Prepared by"],["client","Client / consultant"]]},
  rcv:{g:"qc", ic:"\u{1F4E6}", lb:"Material receiving inspection", pre:"MIR", doc:"MATERIAL RECEIVING INSPECTION", clause:"ISO 9001:2015 8.4 · 8.6",
    tph:"e.g. Delivery of cameras and switches",
    f:[{k:"supplier",lb:"Supplier",req:1},{k:"po",lb:"PO / order reference"},{k:"dn",lb:"Delivery note no."},
       {k:"result",lb:"Result",t:"sel",req:1,o:[["",""],["acc","Accepted"],["rem","Accepted with remarks"],["rej","Rejected"]]},
       {k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"items",lb:"Items received",add:"+ Add item",cols:[
      {k:"item",lb:"Item"},{k:"model",lb:"Make / model"},{k:"qo",lb:"Qty ordered",t:"num"},{k:"qr",lb:"Qty received",t:"num"},
      {k:"sn",lb:"Serial numbers"},{k:"cond",lb:"Condition",t:"sel",o:[["ok","Good"],["dmg","Damaged"],["short","Short"],["wrong","Wrong item"]]},{k:"rem",lb:"Remark"}]}],
    ph:1, fi:1, sg:[["insp","Inspected by"],["store","Received by (store)"]]},
  ins:{g:"qc", ic:"\u{1F527}", lb:"Installation inspection", pre:"INS", doc:"INSTALLATION INSPECTION", clause:"ISO 9001:2015 8.5.1 · 8.6",
    tph:"e.g. CCTV installation — Level 2",
    f:[{k:"system",lb:"System",t:"sys",req:1},{k:"drawing",lb:"Drawing reference"},
       {k:"result",lb:"Result",t:"sel",req:1,o:[["",""],["acc","Accepted"],["rem","Accepted with remarks"],["rej","Rejected — re-inspect"]]},
       {k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"checks",lb:"Inspection checklist",add:"+ Add check",preset:"sys",cols:[
         {k:"item",lb:"Check"},{k:"res",lb:"Result",t:"sel",o:QH_RESULT},{k:"rem",lb:"Remark"}]},
        {k:"devices",lb:"Devices inspected",add:"+ Add device",load:"assets",cols:[
         {k:"sn",lb:"Serial no."},{k:"name",lb:"Device"},{k:"model",lb:"Model"},{k:"area",lb:"Area"},{k:"res",lb:"Result",t:"sel",o:QH_RESULT}]}],
    ph:1, fi:1, sg:[["insp","Inspected by"],["client","Client / consultant"]]},
  itp:{g:"qc", ic:"\u{1F5C2}️", lb:"Inspection & test plan (ITP)", pre:"ITP", doc:"INSPECTION AND TEST PLAN", clause:"ISO 9001:2015 8.1 · 8.6",
    tph:"e.g. ITP — ELV systems",
    f:[{k:"rev",lb:"Revision"},{k:"notes",lb:"Notes",t:"area",full:1}],
    tb:[{k:"acts",lb:"Activities  (H = hold · W = witness · R = review · S = surveillance)",add:"+ Add activity",preset:"itp",cols:[
      {k:"act",lb:"Activity"},{k:"crit",lb:"Standard / acceptance criteria"},
      {k:"pt",lb:"Point",t:"sel",o:[["H","H — hold"],["W","W — witness"],["R","R — review"],["S","S — surveillance"]]},
      {k:"resp",lb:"Responsible"},{k:"rec",lb:"Record"}]}],
    fi:1, sg:[["prep","Prepared by"],["client","Client / consultant"]]},
  sat:{g:"qc", ic:"✅", lb:"Test & commissioning record", pre:"SAT", doc:"TEST AND COMMISSIONING RECORD", clause:"ISO 9001:2015 8.6",
    tph:"e.g. SAT — Access control, Building A",
    f:[{k:"system",lb:"System",t:"sys",req:1},
       {k:"ttype",lb:"Test",t:"sel",req:1,o:[["",""],["pre","Pre-commissioning"],["sat","Site acceptance test (SAT)"],["fat","Factory acceptance test (FAT)"],["int","Integration test"],["re","Retest"]]},
       {k:"inst",lb:"Test instrument",t:"cal"},{k:"witness",lb:"Witnessed by (client)"},
       {k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"tests",lb:"Tests",add:"+ Add test",preset:"sys",cols:[
      {k:"item",lb:"Test"},{k:"exp",lb:"Expected"},{k:"res",lb:"Result",t:"sel",o:QH_RESULT},{k:"rem",lb:"Remark"}]}],
    ph:1, fi:1, sg:[["eng","Tested by"],["client","Witnessed by (client)"]]},
  cbt:{g:"qc", ic:"\u{1F50C}", lb:"Cable test record", pre:"CBT", doc:"CABLE TEST RECORD", clause:"ISO 9001:2015 8.6 · 7.1.5",
    tph:"e.g. Copper permanent links — Floor 1",
    f:[{k:"inst",lb:"Tester",t:"cal",req:1},{k:"std",lb:"Test standard",ph:"e.g. TIA-568.2-D Cat 6A permanent link"},
       {k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"links",lb:"Links tested",add:"+ Add link",cols:[
      {k:"id",lb:"Cable / link ID"},{k:"from",lb:"From"},{k:"to",lb:"To"},{k:"type",lb:"Cable type"},
      {k:"len",lb:"Length (m)",t:"num"},{k:"margin",lb:"Margin (dB)",t:"num"},{k:"res",lb:"Result",t:"sel",o:QH_RESULT},{k:"rem",lb:"Remark"}]}],
    fi:1, sg:[["eng","Tested by"],["client","Witnessed by"]]},
  cal:{g:"qc", ic:"\u{1F4CF}", lb:"Calibration register entry", pre:"CAL", doc:"MEASURING INSTRUMENT CALIBRATION", clause:"ISO 9001:2015 7.1.5",
    tph:"e.g. Fluke DSX-8000 cable analyser", co:1,
    f:[{k:"model",lb:"Make / model",req:1},{k:"serial",lb:"Serial no.",req:1},{k:"cert",lb:"Certificate no.",req:1},
       {k:"lab",lb:"Calibrated by (laboratory)"},{k:"cdate",lb:"Calibration date",t:"date",req:1},{k:"due",lb:"Next due",t:"date",req:1},
       {k:"notes",lb:"Notes",t:"area",full:1}],
    tb:[], fi:1, sg:[]},
  chg:{g:"qc", ic:"\u{1F504}", lb:"Change request", pre:"CHG", doc:"CHANGE REQUEST", clause:"ISO 9001:2015 8.5.6",
    tph:"e.g. Add four cameras to the car park",
    f:[{k:"reqby",lb:"Requested by",req:1},{k:"reason",lb:"Reason",t:"area",full:1,req:1},{k:"desc",lb:"Change described",t:"area",full:1,req:1},
       {k:"cost",lb:"Effect on cost"},{k:"time",lb:"Effect on time"},{k:"cref",lb:"Client instruction / approval ref."},
       {k:"dec",lb:"Decision",t:"sel",o:[["pending","Pending"],["approved","Approved"],["rejected","Rejected"]]}],
    tb:[], fi:1, sg:[["prep","Raised by"],["client","Client approval"]]},
  ncr:{g:"qc", ic:"⚠️", lb:"Non-conformance / defect report", pre:"NCR", doc:"NON-CONFORMANCE REPORT", clause:"ISO 9001:2015 8.7 · 10.2",
    tph:"e.g. Camera C-12 installed at the wrong height", st:{approved:"Closed"},
    f:[{k:"found",lb:"Found by"},{k:"sev",lb:"Severity",t:"sel",o:[["minor","Minor"],["major","Major"],["critical","Critical"]]},
       {k:"desc",lb:"What does not conform",t:"area",full:1,req:1},{k:"cause",lb:"Root cause",t:"area",full:1},
       {k:"disp",lb:"Disposition",t:"sel",o:[["",""],["rework","Rework"],["repair","Repair"],["replace","Replace"],["concession","Use as is (concession)"],["reject","Reject"]]},
       {k:"corr",lb:"Correction done",t:"area",full:1},{k:"ca",lb:"Corrective action (to stop it happening again)",t:"area",full:1},
       {k:"due",lb:"Action due",t:"date"},{k:"retest",lb:"Re-inspection / retest result"}],
    tb:[], ph:1, fi:1, sg:[["raise","Raised by"],["close","Closed by"]]},
  snag:{g:"qc", ic:"\u{1F4CC}", lb:"Punch list", pre:"PL", doc:"PUNCH LIST", clause:"ISO 9001:2015 8.5.1 · 8.7",
    tph:"e.g. Punch list after joint inspection — Block B", st:{approved:"Closed"},
    f:[{k:"walk",lb:"Joint inspection with"},{k:"notes",lb:"Notes",t:"area",full:1}],
    tb:[{k:"items",lb:"Items",add:"+ Add item",cols:[
      {k:"item",lb:"Item"},{k:"loc",lb:"Location"},{k:"resp",lb:"Responsible"},{k:"due",lb:"Due",t:"date"},{k:"st",lb:"Status",t:"sel",o:QH_ACT_ST}]}],
    ph:1, fi:1, sg:[["prep","Prepared by"],["client","Client"]]},
  hnd:{g:"qc", ic:"\u{1F91D}", lb:"Handover certificate", pre:"HOC", doc:"HANDOVER CERTIFICATE", clause:"ISO 9001:2015 8.5.5 · 8.6",
    tph:"e.g. Handover of CCTV and access control — Building A",
    f:[{k:"client",lb:"Client",req:1},{k:"crep",lb:"Client representative",req:1},{k:"contract",lb:"Contract / PO reference"},
       {k:"acc",lb:"Acceptance",t:"sel",req:1,o:[["",""],["full","Accepted in full"],["punch","Accepted with punch list"],["not","Not accepted"]]},
       {k:"warranty",lb:"Warranty starts",t:"date"},{k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"checks",lb:"Handover checklist",add:"+ Add item",preset:"hnd",cols:[{k:"item",lb:"Item"},{k:"res",lb:"Done",t:"sel",o:QH_YESNO},{k:"rem",lb:"Remark"}]},
        {k:"train",lb:"Training attendees",add:"+ Add attendee",cols:[{k:"name",lb:"Name"},{k:"org",lb:"Organisation"},{k:"topic",lb:"Topic"},{k:"date",lb:"Date",t:"date"}]},
        {k:"drw",lb:"As-built drawings issued",add:"+ Add drawing",load:"asbuilt",cols:[{k:"no",lb:"Sheet no."},{k:"title",lb:"Title"},{k:"rev",lb:"Rev."}]},
        {k:"devices",lb:"Equipment handed over",add:"+ Add device",load:"assets",cols:[{k:"sn",lb:"Serial no."},{k:"name",lb:"Device"},{k:"model",lb:"Model"},{k:"area",lb:"Area"}]}],
    ph:1, fi:1, sg:[["eng","Handed over by"],["client","Accepted by (client)"]]},

  // ── HSE ──
  ptw:{g:"hse", ic:"\u{1FAAA}", lb:"Permit to work", pre:"PTW", doc:"PERMIT TO WORK", clause:"ISO 45001:2018 8.1.2 · 8.1.4",
    tph:"e.g. Install cameras on the roof edge", st:{submitted:"Issued", approved:"Closed out"},
    f:[{k:"ptype",lb:"Permit type",t:"sel",req:1,o:[["",""]].concat(_qhOpts(QH_PTW_TYPES)),re:1},
       {k:"work",lb:"Work to be done",t:"area",full:1,req:1},
       {k:"start",lb:"Valid from",t:"dt",req:1},{k:"end",lb:"Valid until",t:"dt",req:1},
       {k:"issuer",lb:"Issued by",req:1},{k:"recv",lb:"Received by (work leader)",req:1},
       {k:"cpermit",lb:"Customer permit no."},{k:"ra",lb:"Risk assessment / method statement ref."},
       {k:"closeby",lb:"Closed out by"},{k:"closeat",lb:"Closed out at",t:"dt"},{k:"closenote",lb:"Close-out remarks",t:"area",full:1}],
    tb:[{k:"prec",lb:"Precautions",add:"+ Add precaution",preset:"ptw",cols:[{k:"item",lb:"Precaution"},{k:"res",lb:"In place",t:"sel",o:QH_YESNO},{k:"rem",lb:"Remark"}]},
        {k:"team",lb:"People working under this permit",add:"+ Add person",cols:[{k:"name",lb:"Name"},{k:"co",lb:"Company"}]}],
    fi:1, sg:[["issuer","Issued by"],["recv","Received by"],["close","Closed out by"]]},
  ra:{g:"hse", ic:"\u{1F9EF}", lb:"Risk assessment", pre:"RA", doc:"RISK ASSESSMENT", clause:"ISO 45001:2018 6.1.2",
    tph:"e.g. Cable pulling in the ceiling void",
    f:[{k:"activity",lb:"Activity assessed",t:"area",full:1,req:1},{k:"assessor",lb:"Assessed by",req:1},{k:"review",lb:"Review date",t:"date"}],
    tb:[{k:"haz",lb:"Hazards  (likelihood and severity 1–5; score = L × S)",add:"+ Add hazard",cols:[
      {k:"haz",lb:"Hazard"},{k:"who",lb:"Who may be harmed"},
      {k:"l",lb:"L",t:"sel",o:[["1","1"],["2","2"],["3","3"],["4","4"],["5","5"]]},{k:"s",lb:"S",t:"sel",o:[["1","1"],["2","2"],["3","3"],["4","4"],["5","5"]]},
      {k:"sc",lb:"Score",t:"calc",fn:r=>qhRaScore(r.l,r.s)},
      {k:"ctl",lb:"Controls"},
      {k:"rl",lb:"Residual L",t:"sel",o:[["",""],["1","1"],["2","2"],["3","3"],["4","4"],["5","5"]]},{k:"rs",lb:"Residual S",t:"sel",o:[["",""],["1","1"],["2","2"],["3","3"],["4","4"],["5","5"]]},
      {k:"rsc",lb:"Residual",t:"calc",fn:r=>qhRaScore(r.rl,r.rs)}]}],
    fi:1, sg:[["assessor","Assessed by"],["appr","Approved by"]]},
  ms:{g:"hse", ic:"\u{1F4D1}", lb:"Method statement", pre:"MS", doc:"METHOD STATEMENT", clause:"ISO 45001:2018 8.1.2 · ISO 9001:2015 8.5.1",
    tph:"e.g. Installation of the access control system",
    f:[{k:"scope",lb:"Scope",t:"area",full:1,req:1},{k:"seq",lb:"Sequence of work",t:"area",full:1,req:1},
       {k:"res",lb:"People, plant and tools",t:"area",full:1},{k:"ppe",lb:"PPE required",t:"area",full:1},
       {k:"emer",lb:"Emergency arrangements",t:"area",full:1},{k:"ra",lb:"Risk assessment ref."},{k:"rev",lb:"Revision"}],
    tb:[], fi:1, sg:[["prep","Prepared by"],["appr","Approved by"]]},
  tbt:{g:"hse", ic:"\u{1F5E3}️", lb:"Toolbox talk", pre:"TBT", doc:"TOOLBOX TALK", clause:"ISO 45001:2018 7.3 · 7.4",
    tph:"e.g. Working safely on ladders",
    f:[{k:"by",lb:"Delivered by",req:1},{k:"dur",lb:"Duration (minutes)",t:"num"},{k:"points",lb:"Key points covered",t:"area",full:1,req:1}],
    tb:[{k:"att",lb:"Attendees",add:"+ Add attendee",cols:[{k:"name",lb:"Name"},{k:"co",lb:"Company"},{k:"trade",lb:"Trade"}]}],
    ph:1, fi:1, sg:[["by","Delivered by"]]},
  erp:{g:"hse", ic:"\u{1F6A8}", lb:"Emergency response plan", pre:"ERP", doc:"EMERGENCY RESPONSE PLAN", clause:"ISO 45001:2018 8.2 · ISO 14001:2015 8.2",
    tph:"e.g. Emergency plan — head office", co:1,
    f:[{k:"scope",lb:"Applies to",t:"sel",req:1,o:[["",""],["office","Office"],["site","Project site"],["both","Office and sites"]]},
       {k:"assembly",lb:"Assembly point",req:1},{k:"alarm",lb:"How the alarm is raised"},
       {k:"proc",lb:"What everyone does",t:"area",full:1,req:1,def:QH_ERP_TEXT},
       {k:"review",lb:"Next review",t:"date"},{k:"rev",lb:"Revision"}],
    tb:[{k:"contacts",lb:"Emergency contacts",add:"+ Add contact",preset:"erp",cols:[{k:"role",lb:"Role"},{k:"name",lb:"Name"},{k:"phone",lb:"Phone"}]}],
    fi:1, sg:[["prep","Prepared by"],["appr","Approved by"]]},
  drl:{g:"hse", ic:"\u{1F3C3}", lb:"Emergency drill", pre:"DRL", doc:"EMERGENCY DRILL RECORD", clause:"ISO 45001:2018 8.2 · ISO 14001:2015 8.2", co:1,
    tph:"e.g. Fire evacuation drill — head office",
    f:[{k:"dtype",lb:"Drill",t:"sel",req:1,o:[["",""],["fire","Fire evacuation"],["first","First aid / medical"],["spill","Spill / environmental"],["rescue","Rescue at height"],["other","Other"]]},
       {k:"scen",lb:"Scenario",t:"area",full:1,req:1},{k:"time",lb:"Start time",t:"time"},
       {k:"evac",lb:"Evacuation time (minutes)",t:"num"},{k:"people",lb:"People taking part",t:"num"},
       {k:"obs",lb:"Observed by",req:1},{k:"found",lb:"What went well and what did not",t:"area",full:1}],
    tb:[{k:"acts",lb:"Actions",add:"+ Add action",cols:[{k:"act",lb:"Action"},{k:"own",lb:"Owner"},{k:"due",lb:"Due",t:"date"},{k:"st",lb:"Status",t:"sel",o:QH_ACT_ST}]}],
    ph:1, fi:1, sg:[["obs","Observed by"]]},
  insp:{g:"hse", ic:"\u{1F50E}", lb:"Site & equipment inspection", pre:"INSP", doc:"SITE AND EQUIPMENT INSPECTION", clause:"ISO 45001:2018 9.1 · ISO 14001:2015 9.1", co:1,
    tph:"e.g. Monthly fire extinguisher check — Level 1",
    f:[{k:"itype",lb:"Inspection",t:"sel",req:1,o:[["",""]].concat(_qhOpts(QH_INSP_TYPES)),re:1},
       {k:"tag",lb:"Equipment ID / location tag"},{k:"by",lb:"Inspected by",req:1},{k:"next",lb:"Next inspection due",t:"date"},
       {k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"checks",lb:"Checklist",add:"+ Add check",preset:"insp",cols:[{k:"item",lb:"Check"},{k:"res",lb:"Result",t:"sel",o:QH_RESULT},{k:"rem",lb:"Remark"}]}],
    ph:1, fi:1, sg:[["by","Inspected by"]]},
  mon:{g:"hse", ic:"\u{1F4C8}", lb:"Environmental & occupational monitoring", pre:"MON", doc:"MONITORING RECORD", clause:"ISO 45001:2018 9.1.1 · ISO 14001:2015 9.1.1", co:1,
    tph:"e.g. Noise during core drilling",
    f:[{k:"param",lb:"What was measured",t:"sel",req:1,o:[["",""]].concat(_qhOpts(QH_MON_PARAMS)),re:1},
       {k:"limit",lb:"Limit",t:"num",req:1,note:"The legal or company limit that applies here."},
       {k:"inst",lb:"Instrument",t:"cal"},{k:"by",lb:"Measured by",req:1},{k:"notes",lb:"Remarks and action taken",t:"area",full:1}],
    tb:[{k:"read",lb:"Readings",add:"+ Add reading",cols:[
      {k:"loc",lb:"Location"},{k:"time",lb:"Time",t:"time"},{k:"val",lb:"Value",t:"num"},
      {k:"ok",lb:"Against limit",t:"calc",fn:(r,rec)=>qhMonEval(r,rec)}]}],
    ph:1, fi:1, sg:[["by","Measured by"]]},
  hinc:{g:"hse", ic:"\u{1F691}", lb:"HSE incident / near miss", pre:"HSI", doc:"HSE INCIDENT REPORT", clause:"ISO 45001:2018 10.2 · ISO 14001:2015 10.2", co:1,
    tph:"e.g. Near miss — tool dropped from a ladder", st:{approved:"Closed"},
    f:[{k:"itype",lb:"Type",t:"sel",req:1,o:[["",""],["injury","Injury"],["near","Near miss"],["prop","Property damage"],["env","Environmental"],["ill","Occupational ill health"]]},
       {k:"time",lb:"Time",t:"time"},{k:"people",lb:"People involved"},{k:"desc",lb:"What happened",t:"area",full:1,req:1},
       {k:"injury",lb:"Injury or damage"},{k:"imm",lb:"Immediate action",t:"area",full:1},
       {k:"inv",lb:"Investigation",t:"area",full:1},{k:"cause",lb:"Root cause",t:"area",full:1},
       {k:"rep",lb:"Reported to (client / authority)"}],
    tb:[{k:"acts",lb:"Corrective actions",add:"+ Add action",cols:[{k:"act",lb:"Action"},{k:"own",lb:"Owner"},{k:"due",lb:"Due",t:"date"},{k:"st",lb:"Status",t:"sel",o:QH_ACT_ST}]}],
    ph:1, fi:1, sg:[["rep","Reported by"],["close","Closed by"]]},
  wst:{g:"hse", ic:"♻️", lb:"Installation waste record", pre:"WST", doc:"WASTE RECORD", clause:"ISO 14001:2015 8.1", co:1,
    tph:"e.g. Waste removed after phase 1",
    f:[{k:"notes",lb:"Remarks",t:"area",full:1}],
    tb:[{k:"items",lb:"Waste",add:"+ Add waste",cols:[
      {k:"wtype",lb:"Waste",t:"sel",o:[["pack","Packaging (cardboard, plastic)"],["cable","Cable off-cuts"],["batt","Batteries"],["ewaste","Electronic waste"],["metal","Metal"],["gen","General"],["other","Other"]]},
      {k:"qty",lb:"Quantity",t:"num"},{k:"unit",lb:"Unit",t:"sel",o:[["kg","kg"],["bag","bags"],["pc","pieces"],["m3","m³"]]},
      {k:"route",lb:"Disposal",t:"sel",o:[["reuse","Reused"],["recycle","Recycled"],["licensed","Licensed contractor"],["return","Returned to supplier"],["general","General waste"]]},
      {k:"recv",lb:"Receiver"},{k:"rcpt",lb:"Receipt / manifest no."}]}],
    ph:1, fi:1, sg:[["by","Recorded by"]]},

  // ── A statement: not applicable, or nothing to report in the period ──
  nas:{g:"gen", ic:"\u{1F4DD}", lb:"Statement (not applicable / nothing to report)", pre:"STM", doc:"STATEMENT", clause:"ISO 9001:2015 4.3 · 7.5", co:1,
    tph:"e.g. No hot work on this project",
    f:[{k:"item",lb:"Auditor item",t:"sel",req:1,o:[["",""]].concat(QH_ITEMS.map(i => [i.k, i.k + " · " + i.lb]))},
       {k:"kind",lb:"Statement",t:"sel",req:1,o:[["",""],["na","Not applicable to this project"],["nil","Nothing to report in the period"]]},
       {k:"why",lb:"Explanation",t:"area",full:1,req:1}],
    tb:[], fi:1, sg:[["by","Stated by"]]},
};
const QH_GROUPS = [["qc","Operations & QC"],["hse","Health, safety & environment"],["gen","Statements"]];
// v339: colours from the shared status set (statusStyle, 01-core.js).
const QH_STATUS = {
  draft:    {lb:"Draft",     ...statusStyle("draft")},
  submitted:{lb:"Submitted", ...statusStyle("pending")},
  approved: {lb:"Approved",  ...statusStyle("approved")},
};
const QH_MAX_PHOTOS = 6;
// Fields that name a person offer the employee list as suggestions.
const QH_PERSON_KEYS = ["issuer","recv","closeby","assessor","by","obs","found","reqby","witness","crep","walk"];
const QH_MAX_FILE_MB = 8;
const QH_CHUNK = 800000;

// ── Small helpers ──────────────────────────────────────────────────────────
function qhKind(k){ return QH_KINDS[k] || null; }
function qhEsc(v){ return escapeHtml(v == null ? "" : String(v)); }
function qhNow(){ return new Date().toISOString(); }
function qhToday(){ try{ return today(); }catch(e){ return new Date().toISOString().slice(0, 10); } }
// v370: this minute as a permit writes it (2026-12-28T17:00), on the company's clock
function qhNowLocal(){ let t = "00:00"; try{ t = (typeof appNow === "function" ? appNow() : new Date()).toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit", timeZone:getAppTZ()}); }catch(e){} return qhToday() + "T" + t; }
function qhId(){ return "qh" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function qhMe(){ const p = state.profile || {}; return String(p.employeeName || p.name || p.email || "").trim(); }
function qhMeEmp(){ const p = state.profile || {}; return String(p.employeeName || "").trim(); }
function qhCanEdit(){ return typeof qhseTabOK === "function" ? qhseTabOK() : isAdmin(); }
function qhCanApprove(){ if(isAdmin()) return true; if(isClient()) return false; return !!(state.profile && state.profile.canQhseApprove); }
function qhStatusLb(rec){
  const K = qhKind(rec && rec.kind), s = (rec && rec.status) || "draft";
  return (K && K.st && K.st[s]) || (QH_STATUS[s] || QH_STATUS.draft).lb;
}
function qhBadge(rec){
  const s = (rec && rec.status) || "draft", c = QH_STATUS[s] || QH_STATUS.draft;
  return `<span style="background:${c.bg};color:${c.fg};padding:2px 9px;border-radius:10px;font-size:10.5px;font-weight:700;white-space:nowrap">${qhEsc(qhStatusLb(rec))}</span>`;
}
function qhOptLb(opts, v){ const o = (opts || []).find(x => String(x[0]) === String(v)); return o ? o[1] : (v == null ? "" : String(v)); }
function qhProjects(){ return (state.projects || []).map(p => p && p.name).filter(Boolean).map(String).sort((a, b) => a.localeCompare(b)); }
function qhRecords(){ return Array.isArray(state.qhse) ? state.qhse : []; }
function qhRaScore(l, s){ const a = Number(l) || 0, b = Number(s) || 0; return (a && b) ? String(a * b) : ""; }
function qhMonEval(row, rec){
  const P = QH_MON_PARAMS[(rec && rec.f && rec.f.param) || ""], lim = Number(rec && rec.f && rec.f.limit), v = Number(row && row.val);
  if(!P || !isFinite(lim) || rec.f.limit === "" || row.val === "" || row.val == null || !isFinite(v)) return "";
  const ok = P.dir === "min" ? v >= lim : v <= lim;
  return ok ? "Within limit" : P.dir === "min" ? "Below limit" : "Over limit";   // v347: 150 lux where 300 is the least said "Over limit"
}
function qhFmtDate(d){ try{ return d ? fmtDate(String(d).slice(0, 10)) : ""; }catch(e){ return String(d || ""); } }
function qhFmtDT(v){
  const s = String(v || ""); if(!s) return "";
  // v347: a moment (approved, signed, attached) is kept in UTC and was printed as
  // it stands: three hours early, and after midnight with the day before.
  if(/T.*Z$/.test(s) && !isNaN(new Date(s))){
    let t = ""; try{ t = new Date(s).toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit", timeZone:getAppTZ()}); }catch(e){ t = new Date(s).toLocaleTimeString("en-GB", {hour:"2-digit", minute:"2-digit"}); }
    return qhFmtDate(tsDay(s)) + " " + t;
  }
  const d = s.slice(0, 10), t = s.length > 10 ? s.slice(11, 16) : "";
  return qhFmtDate(d) + (t ? " " + t : "");
}
// The text a field shows in a document.
function qhFieldText(F, rec){
  const v = rec && rec.f ? rec.f[F.k] : "";
  if(v == null || v === "") return "";
  if(F.t === "sel") return qhOptLb(F.o, v);
  if(F.t === "date") return qhFmtDate(v);
  if(F.t === "dt") return qhFmtDT(v);
  if(F.t === "sys"){ const t = (typeof SYS_TEMPLATES !== "undefined") ? SYS_TEMPLATES.find(x => x.id === v) : null; return t ? t.name : String(v); }
  if(F.t === "cal"){ const c = qhRecords().find(x => x.id === v); return c ? qhCalLabel(c) : "(instrument record removed)"; }
  return String(v);
}
function qhCellText(C, row, rec){
  if(C.t === "calc") return C.fn ? (C.fn(row || {}, rec) || "") : "";
  const v = row ? row[C.k] : "";
  if(v == null || v === "") return C.o === QH_ACT_ST ? "Open" : "";      // v342: it counts as open everywhere; the document left it blank
  if(C.t === "sel") return qhOptLb(C.o, v);
  if(C.t === "date") return qhFmtDate(v);
  return String(v);
}

// ── Calibration: an instrument is only evidence while its certificate is ──
function qhCalLabel(c){
  const f = (c && c.f) || {};
  return [c.title, f.model, f.serial ? "S/N " + f.serial : ""].filter(Boolean).join(" · ");
}
function qhCalStatus(c, onDate){
  const due = String((c && c.f && c.f.due) || "");
  // v339: expired and valid in the shared status set (overdue / done).
  if(!due) return {k:"unknown", lb:"No due date", ...statusStyle("draft")};
  const d = String(onDate || qhToday());
  if(due < d) return {k:"expired", lb:"Expired " + qhFmtDate(due), ...statusStyle("overdue")};
  const soon = new Date(d + "T00:00:00Z"); soon.setUTCDate(soon.getUTCDate() + 30);   // v324: UTC end to end, as _dateAdd
  if(due <= soon.toISOString().slice(0, 10)) return {k:"due", lb:"Due " + qhFmtDate(due), bg:"#FFF3E0", fg:"#E65100"};
  return {k:"valid", lb:"Valid to " + qhFmtDate(due), ...statusStyle("done")};
}
function qhCalList(){ return qhRecords().filter(r => r.kind === "cal" && r.status !== "draft"); }

// ── Data: one listener for the whole collection ──────────────────────────
function subscribeQhse(){
  try{
    const f = window.__fb || {};
    if(!f.onSnapshot || !f.collection || !f.db) return;
    // v342: the next person on this phone starts from their own page, not in the
    // record the last one was writing.
    const who = (state.profile || {}).uid || "";
    if(window._qhWho && window._qhWho !== who) window._qh = {view:"home", kind:"", id:null, rec:null, filter:{project:"", status:"", kind:"", q:""}};
    window._qhWho = who;
    if(!qhCanEdit()){ state.qhse = []; return; }
    if(window._qhSub && (state.unsubs || []).includes(window._qhSub)) return;   // already listening
    const unsub = f.onSnapshot(f.collection(f.db, "qhse"), snap => {
      const items = []; snap.forEach(x => items.push({id:x.id, ...x.data()}));
      state.qhse = items;
      try{ if(window._syncDenied) delete window._syncDenied.qhse; }catch(e){}
      if(state.initialized && typeof scheduleRender === "function") scheduleRender();
    }, err => {
      const denied = /permission|insufficient/i.test((err && (err.code || err.message)) || "");
      window._syncDenied = window._syncDenied || {};
      if(denied) window._syncDenied.qhse = true;
      if(!Array.isArray(state.qhse)) state.qhse = [];
      console.warn("qhse sync:", err && (err.code || err.message));
      if(state.initialized && typeof scheduleRender === "function") scheduleRender();
    });
    window._qhSub = unsub;
    if(Array.isArray(state.unsubs)) state.unsubs.push(unsub);
  }catch(e){ console.warn("qhse sync:", e); }
}

// ── Numbering: each kind keeps its own yearly sequence ──────────────────────
async function qhNextRef(prefix){
  const year = new Date().getFullYear();
  try{
    const {db, doc, runTransaction} = window.__fb || {};
    if(!db || !runTransaction || isOffline()) throw new Error("offline");
    const ref = doc(db, "reportCounters", `${year}_${prefix}`);
    // v347: as every other number since v342: on a weak link the counter may never
    // answer, and Save then did nothing, tap after tap.
    const n = await bootRace(runTransaction(db, async tx => {
      const s = await tx.get(ref);
      const d = s.exists() ? s.data() : {};
      let next = ((d.year === year) ? (d.count || 0) : 0) + 1;
      const taken = refTaken(prefix, year); while(taken.has(next)) next++;   // v370: never a number another record carries (02)
      tx.set(ref, {count:next, year, prefix});
      return next;
    }), 8000, 0);
    if(!n) throw new Error("no answer from the counter");
    return `${prefix}-${year}-${String(n).padStart(4, "0")}`;
  }catch(e){
    // Without the server the sequence cannot be read; a time-based number is
    // still unique, and says it was issued offline.
    return `${prefix}-${year}-T${Date.now().toString(36).toUpperCase().slice(-6)}`;
  }
}

// ── Attachments: chunked in Firestore, like drawing files ──────────────────
const _qhFileMem = new Map();
async function qhFilePut(dataUrl, rid){
  const fb = window.__fb;
  if(!fb || !fb.db || !fb.setDoc) throw new Error("the database is not ready — sign in and try again");
  const fid = "qf" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), parts = [];
  for(let i = 0; i < dataUrl.length; i += QH_CHUNK) parts.push(dataUrl.slice(i, i + QH_CHUNK));
  if(!parts.length) parts.push("");
  let done = 0;
  try{
    for(let i = 0; i < parts.length; i++){
      await _ackWrite(fb.setDoc(fb.doc(fb.db, "qhseFiles", fid + "_" + i),
        {rid:rid || "", fid, i, n:parts.length, data:parts[i], by:qhMeEmp(), at:qhNow()}));
      done++;
    }
  }catch(e){
    for(let i = 0; i < done; i++){ try{ await _ackWrite(fb.deleteDoc(fb.doc(fb.db, "qhseFiles", fid + "_" + i))); }catch(_){} }
    throw e;
  }
  _qhFileMem.set(fid, dataUrl);
  return {fid, parts:parts.length};
}
async function qhFileGet(fid, parts){
  if(!fid) return null;
  if(_qhFileMem.has(fid)) return _qhFileMem.get(fid);
  const fb = window.__fb;
  if(!fb || !fb.getDoc) throw new Error("the database is not ready");
  const n = Math.max(1, Number(parts) || 1);
  const snaps = await Promise.all(Array.from({length:n}, (_, i) => fb.getDoc(fb.doc(fb.db, "qhseFiles", fid + "_" + i))));
  const got = snaps.map(s => (s && s.exists && s.exists()) ? s.data() : null);
  if(got.some(x => !x)) throw new Error("part of the file is missing");
  const data = got.sort((a, b) => a.i - b.i).map(x => x.data || "").join("");
  _qhFileMem.set(fid, data);
  return data;
}
async function qhFileDel(fid, parts){
  const fb = window.__fb;
  if(!fid || !fb || !fb.deleteDoc) return;
  const n = Math.max(1, Number(parts) || 1);
  // v342: through _ackWrite — offline the first delete never answered, so the rest was never asked for
  for(let i = 0; i < n; i++){ try{ await _ackWrite(fb.deleteDoc(fb.doc(fb.db, "qhseFiles", fid + "_" + i))); }catch(e){} }
  _qhFileMem.delete(fid);
}
// v342: a file attached to a record that is then cancelled goes from the store
// again; it stayed there with nothing pointing at it.
function qhDropUploads(rec){
  if(!rec || !(rec.files || []).length) return;
  const saved = (qhRecords().find(r => r.id === rec._id) || {}).files || [];
  rec.files.filter(x => !saved.some(f => f.fid === x.fid)).forEach(x => qhFileDel(x.fid, x.parts));
}
function qhDataUrlBlob(dataUrl){
  const m = /^data:([^;,]*)(;base64)?,(.*)$/s.exec(String(dataUrl || ""));
  if(!m) return null;
  const type = m[1] || "application/octet-stream";
  if(!m[2]) return new Blob([decodeURIComponent(m[3])], {type});
  const bin = atob(m[3]), u = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return new Blob([u], {type});
}
function qhDownload(blob, name){
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = name; a.rel = "noopener"; a.style.display = "none";
  document.body.appendChild(a); a.click();
  setTimeout(() => { try{ URL.revokeObjectURL(url); a.remove(); }catch(e){} }, 4000);
}
function qhSafeName(s){ return String(s || "record").replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-").replace(/\s+/g, " ").trim().slice(0, 80) || "record"; }

// ── Screen state ───────────────────────────────────────────────────────────
window._qh = window._qh || {view:"home", kind:"", id:null, rec:null, filter:{project:"", status:"", kind:"", q:""}};

function qhBlank(kind){
  const K = qhKind(kind) || {f:[], tb:[]};
  const rec = {kind, ref:"", project:"", site:"", date:qhToday(), title:"", status:"draft",
               f:{}, rows:{}, photos:[], files:[], sigs:{}};
  (K.f || []).forEach(F => { rec.f[F.k] = F.def != null ? F.def : ""; });
  if(kind === "chg") rec.f.dec = "pending";
  if(kind === "ncr") rec.f.sev = "minor";
  (K.tb || []).forEach(T => { rec.rows[T.k] = qhPreset(T, rec) || []; });
  return rec;
}
// The rows a table starts with, where the kind has a standard set.
function qhPreset(T, rec){
  const mk = items => items.map(t => ({item:t, res:"", rem:""}));
  if(T.preset === "hnd") return mk(QH_HND_PRE);
  if(T.preset === "itp") return QH_ITP_PRE.map(a => ({act:a[0], crit:a[1], pt:a[2], resp:a[3], rec:a[4]}));
  if(T.preset === "erp") return QH_ERP_CONTACTS.map(r => ({role:r, name:"", phone:""}));
  if(T.preset === "ptw"){ const P = QH_PTW_TYPES[rec && rec.f && rec.f.ptype]; return P ? mk(P.pre) : []; }
  if(T.preset === "insp"){ const P = QH_INSP_TYPES[rec && rec.f && rec.f.itype]; return P ? mk(P.pre) : []; }
  if(T.preset === "sys"){
    const id = rec && rec.f && rec.f.system;
    const t = id && typeof SYS_TEMPLATES !== "undefined" ? SYS_TEMPLATES.find(x => x.id === id) : null;
    return t ? (t.checks || []).map(c => ({item:c, exp:"", res:"", rem:""})) : [];
  }
  return null;
}
// v342: nor may a check typed by hand be among them — choosing the type after
// typing it replaced it with the standard list.
function qhRowsUntouched(rows, T){
  const L = !T ? [] : T.preset === "ptw" ? Object.values(QH_PTW_TYPES).map(x => x.pre) : T.preset === "insp" ? Object.values(QH_INSP_TYPES).map(x => x.pre)
    : typeof SYS_TEMPLATES !== "undefined" ? SYS_TEMPLATES.map(t => t.checks || []) : [];
  const std = new Set([].concat(...L));
  return !(rows || []).some(r => Object.keys(r || {}).some(k => String(r[k] || "").trim() !== "" && (k !== "item" || !std.has(r[k]))));
}

// ── Editing ────────────────────────────────────────────────────────────────
function qhSigKey(slot){ return "qh_" + slot; }
function qhLoadSigs(rec){
  const K = qhKind(rec.kind) || {};
  (K.sg || []).forEach(([slot]) => {
    const s = rec.sigs && rec.sigs[slot];
    if(s && s.img) window._sigStore[qhSigKey(slot)] = s.img; else delete window._sigStore[qhSigKey(slot)];
    if(window._sigOpen) delete window._sigOpen[qhSigKey(slot)];
  });
}
// v370: a signature is kept beside the record until it is saved. One just drawn (the client's,
// on an open record) was lost without the question when another record was opened.
function qhSigsNew(rec){ return ((qhKind(rec.kind) || {}).sg || []).some(([slot]) => (window._sigStore[qhSigKey(slot)] || "") !== (((rec.sigs || {})[slot] || {}).img || "")); }
window.qhNew = function(kind){
  if(!qhCanEdit()) return toast("You do not have QHSE access");
  if(!qhKind(kind)) return toast("Choose a record type");
  const rec = qhBlank(kind);
  // v347: from Audit readiness, the project chosen there. It took the one the list of
  // records was last filtered by: a permit for one project opened with another's name.
  const pj = window._qh.view === "dash" ? (window._qhPack || {}).project : (window._qh.filter || {}).project;
  if(pj && pj !== "__co") rec.project = pj;
  rec._id = qhId();
  window._qh.rec = rec; window._qh.id = null; window._qh.kind = kind; window._qh.view = "edit"; window._qh.was = JSON.stringify(rec);
  qhLoadSigs(rec);
  render();
};
window.qhOpen = async function(id){
  const r = qhRecords().find(x => x.id === id);
  if(!r) return toast("Record not found");
  // v347: opened from Search (Last opened) while another record was being written:
  // what had been typed was gone without a word.
  const q = window._qh;
  if(q.view === "edit" && q.rec && (JSON.stringify(q.rec) !== q.was || qhSigsNew(q.rec))){
    if(!await uiConfirm(`“${q.rec.title || (qhKind(q.rec.kind) || {}).lb || "A record"}” is open and not saved.\n\nLeave it and lose what was typed?`, {title:"Not saved", okText:"Leave it", danger:true})) return void render();
    qhDropUploads(q.rec);
  }
  if(typeof seenAdd === "function") seenAdd("qhse", id);          // v343: Last opened
  window._qh.id = id; window._qh.kind = r.kind; window._qh.view = "view"; window._qh.rec = null;
  render();
};
window.qhEdit = function(id){
  const r = qhRecords().find(x => x.id === id);
  if(!r) return toast("Record not found");
  if(r.status === "approved") return toast("An approved record is read-only — reopen it first");
  const rec = JSON.parse(JSON.stringify(r));
  const K = qhKind(rec.kind) || {f:[], tb:[]};
  rec.f = rec.f || {}; rec.rows = rec.rows || {}; rec.photos = rec.photos || []; rec.files = rec.files || []; rec.sigs = rec.sigs || {};
  (K.f || []).forEach(F => { if(rec.f[F.k] == null) rec.f[F.k] = ""; });
  (K.tb || []).forEach(T => { if(!Array.isArray(rec.rows[T.k])) rec.rows[T.k] = []; });
  rec._id = id;
  window._qh.rec = rec; window._qh.id = id; window._qh.kind = rec.kind; window._qh.view = "edit"; window._qh.was = JSON.stringify(rec);
  qhLoadSigs(rec);
  render();
};
window.qhBack = function(){
  const q = window._qh;
  if(q.view === "edit") qhDropUploads(q.rec);
  q.view = (q.view === "edit" && q.id) ? "view" : "list";
  q.rec = null;
  if(q.view === "list") q.id = null;
  render();
};
window.qhGo = function(view, kind){
  const q = window._qh;
  q.view = view || "home"; q.rec = null; q.id = null;
  if(kind != null) q.filter.kind = kind;
  if(kind != null || q.view !== "list") delete q.filter.only;      // v347: see qhDashOpen
  render();
};
window.qhShowWaiting = function(){ window._qh.filter.status = "submitted"; window._qh.filter.kind = ""; delete window._qh.filter.only; qhGo("list"); };
window.qhFilter = function(k, v){ window._qh.filter[k] = v; delete window._qh.filter.only; render(); };
window.qhSearch = function(v){
  window._qh.filter.q = v; delete window._qh.filter.only;
  clearTimeout(window._qhSearchT);
  window._qhSearchT = setTimeout(() => render(), 350);   // typing must not repaint on every key
};
// A record field. Plain text never repaints (the caret would jump); a choice
// that changes the form does.
window.qhSet = function(k, v){
  const rec = window._qh.rec; if(!rec) return;
  rec[k] = v;
  if(k === "project") render();
};
window.qhSetF = function(k, v, re){
  const rec = window._qh.rec; if(!rec) return;
  rec.f[k] = v;
  const K = qhKind(rec.kind) || {};
  // A permit or inspection type brings its standard checklist, unless rows
  // were already filled in by hand.
  if(k === "ptype" || k === "itype" || k === "system"){
    (K.tb || []).filter(T => ["ptw", "insp", "sys"].includes(T.preset)).forEach(T => {
      if(qhRowsUntouched(rec.rows[T.k], T)) rec.rows[T.k] = qhPreset(T, rec) || [];
    });
  }
  if(re) render();
  else qhRefreshCalc();
};
window.qhRow = function(tk, i, ck, v, re){
  const rec = window._qh.rec; if(!rec || !rec.rows[tk] || !rec.rows[tk][i]) return;
  rec.rows[tk][i][ck] = v;
  if(re) render(); else qhRefreshCalc();
};
window.qhRowAdd = function(tk){
  const rec = window._qh.rec; if(!rec) return;
  (rec.rows[tk] = rec.rows[tk] || []).push({});
  render();
};
window.qhRowDel = function(tk, i){
  const rec = window._qh.rec; if(!rec || !rec.rows[tk]) return;
  rec.rows[tk].splice(i, 1);
  render();
};
window.qhRowsPreset = async function(tk){
  const rec = window._qh.rec; if(!rec) return;
  const K = qhKind(rec.kind) || {}, T = (K.tb || []).find(x => x.k === tk);
  if(!T) return;
  const rows = qhPreset(T, rec);
  if(!rows || !rows.length) return toast(T.preset === "sys" ? "Choose the system first" : "Choose the type first");
  if((rec.rows[tk] || []).length && !await uiConfirm("Replace the rows with the standard list?\n\nWhat is in the table now is replaced.", {okText:"Replace"})) return;
  rec.rows[tk] = rows; render();
};
// Rows filled from what the app already holds: devices from Assets, as-built
// sheets from Drawings.
window.qhRowsLoad = function(tk){
  const rec = window._qh.rec; if(!rec) return;
  const K = qhKind(rec.kind) || {}, T = (K.tb || []).find(x => x.k === tk);
  if(!T) return;
  const proj = String(rec.project || "").trim();
  if(!proj) return toast("Choose the project first");
  const have = new Set((rec.rows[tk] || []).map(r => String(r.sn || r.no || "") + "|" + String(r.name || r.title || "")));
  let add = [];
  if(T.load === "assets"){
    const site = String(rec.site || "").trim().toLowerCase();
    add = (state.devices || []).filter(d => String(d.project || "").trim() === proj
        && (!site || [d.area, d.site, d.location].some(x => String(x || "").toLowerCase().includes(site))))
      .map(d => ({sn:d.serialNumber || "", name:d.deviceName || d.deviceCode || d.system || "", model:[d.vendor, d.model].filter(Boolean).join(" "),
                  area:d.area || d.site || "", res:""}));
  }else if(T.load === "asbuilt"){
    add = (state.drawings || []).filter(d => String(d.project || "").trim() === proj && String(d.status || "") === "asbuilt")
      .map(d => ({no:d.sheetNo || "", title:d.title || "", rev:d.rev || ""}));
  }
  add = add.filter(r => !have.has(String(r.sn || r.no || "") + "|" + String(r.name || r.title || "")));
  if(!add.length) return toast(T.load === "asbuilt" ? "No as-built drawings found for this project" : "No more devices found in Assets for this project" + (rec.site ? " and area" : ""));
  rec.rows[tk] = (rec.rows[tk] || []).concat(add);
  toast(add.length + " added ✓");
  render();
};
// Calculated cells (risk score, limit check) update in place while typing.
function qhRefreshCalc(){
  const rec = window._qh.rec; if(!rec) return;
  const K = qhKind(rec.kind) || {};
  (K.tb || []).forEach(T => (T.cols || []).forEach(C => {
    if(C.t !== "calc") return;
    (rec.rows[T.k] || []).forEach((r, i) => {
      const el = document.getElementById(`qhc_${T.k}_${i}_${C.k}`);
      if(el) el.textContent = qhCellText(C, r, rec) || "—";
    });
  }));
}

// Photos, kept small and inside the record.
window.qhPhotoAdd = async function(inp){
  const rec = window._qh.rec; if(!rec || !inp || !inp.files) return;
  const files = Array.from(inp.files);
  // v347: counted like a file being attached — a record saved while its photos were
  // still being prepared was saved without them, and nothing said so.
  window._qhUploading = (window._qhUploading || 0) + 1;
  try{
    for(const file of files){
      if((rec.photos || []).length >= QH_MAX_PHOTOS){ toast(`Up to ${QH_MAX_PHOTOS} photos on one record`); break; }
      try{
        const data = await compressImage(file, 1024, 0.6);
        rec.photos.push({data, sizeKB:base64SizeKB(data), cap:"", at:qhNow()});
      }catch(e){ toast("⚠ " + (file.name || "That file") + " is not a picture"); }
    }
  }finally{ window._qhUploading = Math.max(0, (window._qhUploading || 1) - 1); }
  try{ inp.value = ""; }catch(e){}
  render();
};
window.qhPhotoCap = function(i, v){ const rec = window._qh.rec; if(rec && rec.photos[i]) rec.photos[i].cap = v; };
window.qhPhotoOpen = function(i){ const q = window._qh, r = q.view === "edit" ? q.rec : qhRecords().find(x => x.id === q.id); if(r) phOpen(r.photos || [], i, {title:"Photo", sub:r.ref || ""}); };   // v348
window.qhPhotoDel = function(i){ const rec = window._qh.rec; if(rec){ rec.photos.splice(i, 1); render(); } };

// Files: stored at once, so a large file is not held in memory until save.
window.qhFileAdd = async function(inp){
  const rec = window._qh.rec; if(!rec || !inp || !inp.files || !inp.files[0]) return;
  const file = inp.files[0];
  try{ inp.value = ""; }catch(e){}
  if(file.size > QH_MAX_FILE_MB * 1024 * 1024) return toast(`⚠ ${file.name} is over ${QH_MAX_FILE_MB} MB — attach a smaller copy`);
  if((rec.files || []).length >= 10) return toast("Up to 10 files on one record");
  toast("Attaching " + file.name + "…");
  window._qhUploading = (window._qhUploading || 0) + 1;
  try{
    const data = await new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result || "")); r.onerror = () => rej(new Error("the file could not be read")); r.readAsDataURL(file); });
    const put = await qhFilePut(data, rec._id || "");
    if(window._qh.rec !== rec) return void qhFileDel(put.fid, put.parts);      // v342: cancelled meanwhile
    rec.files.push({fid:put.fid, parts:put.parts, name:String(file.name || "file"), type:String(file.type || ""), size:file.size, at:qhNow(), by:qhMe()});
    saveToast("Attached " + file.name + " ✓ — save the record to keep it");
    render();
  }catch(e){ toast("⚠ Could not attach the file: " + ((e && e.message) || e)); }
  finally{ window._qhUploading = Math.max(0, (window._qhUploading || 1) - 1); }
};
window.qhFileRemove = async function(i){
  const rec = window._qh.rec; if(!rec || !rec.files[i]) return;
  const x = rec.files[i];
  if(!await uiConfirm(`Remove ${x.name} from this record?`, {okText:"Remove"})) return;
  rec.files.splice(i, 1);
  // A file already in a saved record stays in the store until the record is
  // saved without it; a file attached in this session goes now.
  const saved = window._qh.id ? (qhRecords().find(r => r.id === window._qh.id) || {}).files || [] : [];
  if(!saved.some(f => f.fid === x.fid)) qhFileDel(x.fid, x.parts);
  render();
};
window.qhFileOpen = async function(rid, fid){
  const r = qhRecords().find(x => x.id === rid) || {};
  // v342: one just attached to a saved record is only on the form until it is saved
  const x = (r.files || []).concat((window._qh.rec || {}).files || []).find(f => f.fid === fid);
  if(!x) return toast("File not found");
  try{
    toast("Opening " + x.name + "…");
    const data = await qhFileGet(x.fid, x.parts);
    const blob = qhDataUrlBlob(data);
    if(!blob) throw new Error("the stored file is damaged");
    qhDownload(blob, qhSafeName(x.name));
  }catch(e){ toast("⚠ Could not open the file: " + ((e && e.message) || e)); }
};
window.qhSigName = function(slot, v){
  const rec = window._qh.rec; if(!rec) return;
  rec.sigs[slot] = Object.assign({}, rec.sigs[slot] || {}, {name:v});
};

// ── Checks before a record is saved, submitted or approved ─────────────────
function qhCheck(rec, toStatus){
  const K = qhKind(rec.kind);
  if(!K) return "Unknown record type";
  if(!String(rec.title || "").trim()) return "Give the record a title";
  if(!rec.date) return "Enter the date";
  if(toStatus === "draft") return "";
  if(!K.co && !String(rec.project || "").trim()) return "Choose the project";
  for(const F of K.f || []){
    if(F.req && (rec.f[F.k] == null || String(rec.f[F.k]).trim() === "")) return F.lb + " is needed";
  }
  // An instrument outside its calibration is not evidence of anything.
  for(const F of (K.f || []).filter(x => x.t === "cal")){
    const id = rec.f[F.k]; if(!id) continue;
    const c = qhRecords().find(x => x.id === id);
    if(!c) return "The instrument chosen no longer exists — pick another";
    const st = qhCalStatus(c, rec.date);
    if(st.k === "expired") return `The instrument's calibration expired on ${qhFmtDate(c.f.due)}, before this test — pick a calibrated instrument`;
  }
  if(rec.kind === "ptw" && rec.f.start && rec.f.end && rec.f.end <= rec.f.start) return "The permit must end after it starts";
  if(rec.kind === "cal" && rec.f.cdate && rec.f.due && rec.f.due <= rec.f.cdate) return "The next due date must be after the calibration date";
  if(toStatus !== "approved") return "";
  const filled = L => (L || []).filter(a => Object.values(a || {}).some(v => String(v == null ? "" : v).trim() !== ""));   // v347: a line added and left empty is not saved, so it is no open action
  // Approval / close-out: what an auditor would look for before it closes.
  if(rec.kind === "ptw" && !(String(rec.f.closeby || "").trim() && rec.f.closeat)) return "Fill in who closed the permit out and when";
  if(rec.kind === "ptw" && (rec.rows.prec || []).some(r => r.res === "no")) return "A precaution is marked not in place — a permit cannot be closed out on that record";
  if(rec.kind === "ncr" && !rec.f.disp) return "Choose the disposition before closing";
  if(rec.kind === "ncr" && !String(rec.f.corr || "").trim()) return "Record the correction before closing";
  if(rec.kind === "hinc" && !String(rec.f.cause || "").trim()) return "Record the root cause before closing";
  if(["hinc", "drl"].includes(rec.kind) && filled(rec.rows.acts).some(a => a.st !== "done")) return "Every action must be done before closing";
  if(rec.kind === "snag" && filled(rec.rows.items).some(a => a.st !== "done")) return "Every punch-list item must be done before closing";
  if(rec.kind === "chg" && rec.f.dec === "pending") return "Record the client's decision before approving";
  if(["sat", "cbt", "ins"].includes(rec.kind)){
    const fails = []
      .concat(rec.rows.tests || [], rec.rows.links || [], rec.rows.checks || [], rec.rows.devices || [])
      .filter(r => r.res === "fail").length;
    if(fails) return `${fails} ${fails === 1 ? "item" : "items"} failed — raise a non-conformance report, retest, and record the retest`;
  }
  if(rec.kind === "hnd" && rec.f.acc === "not") return "The client has not accepted — the certificate cannot be approved";
  return "";
}

function qhClean(rec){
  const K = qhKind(rec.kind) || {f:[], tb:[], sg:[]};
  const f = {}, rows = {}, sigs = {};
  (K.f || []).forEach(F => { const v = rec.f[F.k]; f[F.k] = v == null ? "" : (F.t === "area" ? String(v) : String(v).trim()); });
  (K.tb || []).forEach(T => {
    rows[T.k] = (rec.rows[T.k] || []).map(r => {
      const o = {};
      (T.cols || []).forEach(C => { if(C.t !== "calc"){ const v = r[C.k]; o[C.k] = v == null ? "" : String(v).trim(); } });
      return o;
    }).filter(o => Object.values(o).some(v => v !== ""));
  });
  (K.sg || []).forEach(([slot]) => {
    const img = window._sigStore[qhSigKey(slot)] || "";
    const old = (rec.sigs && rec.sigs[slot]) || {};
    const name = String(old.name || "").trim();
    if(img || name) sigs[slot] = {img, name, at:(img && img === old.img && old.at) ? old.at : (img ? qhNow() : "")};
  });
  return {
    kind:rec.kind, ref:rec.ref || "", project:String(rec.project || "").trim(), site:String(rec.site || "").trim(),
    date:String(rec.date || ""), title:String(rec.title || "").trim(), status:rec.status || "draft",
    f, rows, sigs,
    photos:(rec.photos || []).map(p => ({data:p.data, sizeKB:p.sizeKB || 0, cap:String(p.cap || "").trim(), at:p.at || ""})),
    files:(rec.files || []).map(x => ({fid:x.fid, parts:x.parts, name:x.name, type:x.type || "", size:x.size || 0, at:x.at || "", by:x.by || ""})),
    by:rec.by || qhMeEmp(), byName:rec.byName || qhMe(), at:rec.at || qhNow(), upd:qhNow(), updBy:qhMe(),
    apprBy:rec.apprBy || "", apprAt:rec.apprAt || "",
  };
}

// v342: two people can have the same record open. The second save replaced the
// first one's answers, and a draft saved over a record approved meanwhile took
// the approval away. Same question as for a drawing (dwSave).
async function qhStillMine(rec){
  if(!window._qh.id) return true;                       // a new record: nobody else has it
  const cur = qhRecords().find(r => r.id === window._qh.id);
  if(!cur) return uiConfirm("This record was deleted while you had it open.\n\nSave it again?", {title:"Deleted by someone else", okText:"Save it again"});
  if(String(cur.upd || "") === String(rec.upd || "")) return true;
  const who = cur.updBy || "Someone";
  if(cur.status === "approved" && rec.status !== "approved"){
    toast(`⚠ ${who} ${qhStatusLb(cur).toLowerCase()} this record while you had it open, so your changes were not saved. It has to be reopened first.`);
    return false;
  }
  return uiConfirm(`${who} saved this record at ${qhFmtDT(cur.upd)}, after you opened it.\n\nReplace their version with yours?`, {title:"Saved by someone else", okText:"Replace with mine", danger:true});
}

// Save as draft, submit, or (approver) approve / close.
window.qhSave = async function(toStatus){
  const rec = window._qh.rec; if(!rec) return;
  if(!qhCanEdit()) return toast("You do not have QHSE access");
  const want = toStatus || "draft";
  if(want === "approved" && !qhCanApprove()) return toast("Only a QHSE approver can approve or close a record");
  const err = qhCheck(rec, want);
  if(err) return toast("⚠ " + err);
  if(window._qhUploading) return toast("⏳ A file or photo is still being attached — save when it is done");   // v342: the record was saved without it
  if(!await qhStillMine(rec)) return;
  const doc = qhClean(rec);
  doc.status = want;
  if(want === "approved"){ doc.apprBy = qhMe(); doc.apprAt = qhNow(); }
  else { doc.apprBy = ""; doc.apprAt = ""; }
  if(JSON.stringify(doc).length > 900000) return toast("⚠ The record is too large to save — remove a photo or two (attach large pictures as files instead)");
  if(window._qhSaving) return;
  window._qhSaving = true;
  try{
    if(!doc.ref) doc.ref = rec.ref = await qhNextRef((qhKind(rec.kind) || {}).pre || "QHS");     // v342: kept, so a retry does not use up the next number
    const id = window._qh.id || rec._id || qhId();
    doc.id = id;
    // v342: read before the save — the live list already holds the new record
    // after it, so a file taken off was never removed from the store.
    const before = (qhRecords().find(r => r.id === id) || {}).files || [];
    const how = await fbSave("qhse", doc);
    if(!how) return;
    // A file taken off a saved record goes from the store once the record no
    // longer points at it.
    before.filter(x => !doc.files.some(f => f.fid === x.fid)).forEach(x => qhFileDel(x.fid, x.parts));
    (qhKind(rec.kind).sg || []).forEach(([slot]) => delete window._sigStore[qhSigKey(slot)]);
    window._qh.id = id; window._qh.rec = null; window._qh.view = "view";
    saveToast(`${doc.ref} ${want === "draft" ? "saved as draft" : want === "submitted" ? (rec.kind === "ptw" ? "issued" : "submitted") : qhStatusLb(doc).toLowerCase()} ✓`);
    render();
  }finally{ window._qhSaving = false; }
};
// v347: the record as it is now, once the question was answered. Approve and
// Reopen wrote the copy read before it, so a change saved by somebody else while
// the question stood there was taken back, and the record closed over it.
function qhSame(r){
  const cur = qhRecords().find(x => x.id === r.id);
  if(cur && String(cur.upd || "") === String(r.upd || "") && cur.status === r.status) return true;
  toast(cur ? `⚠ ${cur.updBy || "Someone"} saved ${r.ref || "this record"} just now — read it again first` : "⚠ This record was deleted meanwhile");
  render();
  return false;
}
// Approve or close straight from the record view.
window.qhApprove = async function(id){
  if(!qhCanApprove()) return toast("Only a QHSE approver can do that");
  const r = qhRecords().find(x => x.id === id); if(!r) return;
  const rec = JSON.parse(JSON.stringify(r)); rec.f = rec.f || {}; rec.rows = rec.rows || {};
  const err = qhCheck(rec, "approved");
  if(err){ toast("⚠ " + err); return; }
  const label = ((qhKind(r.kind) || {}).st || {}).approved || "Approve";
  if(!await uiConfirm(`${label === "Approve" ? "Approve" : label} ${r.ref}?\n\nIt becomes read-only. An approver can reopen it if it has to change.`, {okText:label === "Approve" ? "Approve" : label.replace(/^Closed/, "Close")})) return;
  if(!qhSame(r)) return;
  const how = await fbSave("qhse", Object.assign({}, r, {status:"approved", apprBy:qhMe(), apprAt:qhNow(), upd:qhNow(), updBy:qhMe()}));
  if(how) saveToast(`${r.ref} ${qhStatusLb({kind:r.kind, status:"approved"}).toLowerCase()} ✓`);
};
window.qhReopen = async function(id){
  if(!qhCanApprove()) return toast("Only a QHSE approver can reopen a record");
  const r = qhRecords().find(x => x.id === id); if(!r) return;
  if(!await uiConfirm(`Reopen ${r.ref}?\n\nIt goes back to submitted so it can be corrected, then approved again.`, {okText:"Reopen"})) return;
  if(!qhSame(r)) return;
  const how = await fbSave("qhse", Object.assign({}, r, {status:"submitted", apprBy:"", apprAt:"", reopenedBy:qhMe(), reopenedAt:qhNow(), upd:qhNow(), updBy:qhMe()}));
  if(how) saveToast(`${r.ref} reopened ✓`);
};
window.qhDel = async function(id){
  if(!qhCanApprove()) return toast("Only a QHSE approver can delete a record");
  const r = qhRecords().find(x => x.id === id); if(!r) return;
  window._qh.view = "list"; window._qh.id = null; window._qh.rec = null;
  // Attachments stay in the store, so restoring the record from the Recycle
  // Bin brings them back with it.
  await deleteWithUndo("qhse", id, `${r.ref || "Record"} deleted`);
  render();
};

// ── Screens ────────────────────────────────────────────────────────────────
function _qhFieldHTML(F, rec, ro){
  const v = rec.f[F.k] == null ? "" : rec.f[F.k];
  const req = F.req ? ' <span class="req">*</span>' : "";
  const note = F.note ? `<div style="font-size:10px;color:var(--muted);margin-top:4px;line-height:1.6">${qhEsc(F.note)}</div>` : "";
  const full = (F.full || F.t === "area") ? ' style="grid-column:1/-1"' : "";
  const on = `qhSetF('${F.k}',this.value${F.re || F.t === "sel" || F.t === "sys" || F.t === "cal" ? ",1" : ""})`;
  let ctl = "";
  if(F.t === "area"){
    ctl = `<textarea rows="${F.k === "proc" || F.k === "seq" ? 7 : 3}" oninput="${on}" placeholder="${qhEsc(F.ph || "")}">${qhEsc(v)}</textarea>`;
  }else if(F.t === "sel"){
    ctl = `<select onchange="${on}">${(F.o || []).map(o => `<option value="${qhEsc(o[0])}" ${String(v) === String(o[0]) ? "selected" : ""}>${o[0] === "" ? "— select —" : qhEsc(o[1])}</option>`).join("")}</select>`;
  }else if(F.t === "sys"){
    const opts = (typeof SYS_TEMPLATES !== "undefined" ? SYS_TEMPLATES : []).map(t => [t.id, (t.icon ? t.icon + " " : "") + t.name]);
    ctl = `<select onchange="${on}"><option value="">— select —</option>${opts.map(o => `<option value="${qhEsc(o[0])}" ${v === o[0] ? "selected" : ""}>${qhEsc(o[1])}</option>`).join("")}</select>`;
  }else if(F.t === "cal"){
    const cals = qhCalList();
    ctl = `<select onchange="${on}"><option value="">— ${cals.length ? "select" : "no instruments in the calibration register yet"} —</option>${cals.map(c => {
      const st = qhCalStatus(c, rec.date);
      return `<option value="${qhEsc(c.id)}" ${v === c.id ? "selected" : ""}>${qhEsc(qhCalLabel(c))} · ${qhEsc(st.lb)}</option>`;
    }).join("")}</select>`;
    const cur = cals.find(c => c.id === v);
    if(cur){ const st = qhCalStatus(cur, rec.date); ctl += `<div style="margin-top:5px"><span style="background:${st.bg};color:${st.fg};padding:2px 9px;border-radius:10px;font-size:10.5px;font-weight:700">${qhEsc(st.lb)}</span></div>`; }
  }else{
    const type = F.t === "date" ? "date" : F.t === "time" ? "time" : F.t === "dt" ? "datetime-local" : F.t === "num" ? "number" : "text";
    const ev = (type === "text" || type === "number") ? "oninput" : "onchange";
    ctl = `<input type="${type}" value="${qhEsc(v)}" ${ev}="${on}" placeholder="${qhEsc(F.ph || "")}"${type === "text" && QH_PERSON_KEYS.includes(F.k) ? ' list="qhPeople"' : ""}>`;
  }
  if(ro) ctl = `<div style="padding:6px 0;white-space:pre-wrap;line-height:1.6">${qhEsc(qhFieldText(F, rec)) || '<span style="color:var(--muted)">—</span>'}</div>`;
  return `<div class="field${F.t === "dt" ? " dt-w" : ""}"${full}><label>${qhEsc(F.lb)}${req}</label>${ctl}${note}</div>`;   // v344: a date with its time takes the whole row on a phone
}
function _qhTableHTML(T, rec){
  const rows = rec.rows[T.k] || [];
  const hasCalc = T.cols.some(x => x.t === "calc") ? 1 : 0;
  const cell = (C, r, i) => {
    const v = r[C.k] == null ? "" : r[C.k];
    if(C.t === "calc") return `<td id="qhc_${T.k}_${i}_${C.k}" style="font-weight:700;white-space:nowrap">${qhEsc(qhCellText(C, r, rec) || "—")}</td>`;
    if(C.t === "sel") return `<td><select style="min-width:84px" onchange="qhRow('${T.k}',${i},'${C.k}',this.value,${hasCalc})">
      <option value=""></option>${(C.o || []).filter(o => o[0] !== "").map(o => `<option value="${qhEsc(o[0])}" ${String(v) === String(o[0]) ? "selected" : ""}>${qhEsc(o[1])}</option>`).join("")}</select></td>`;
    const type = C.t === "date" ? "date" : C.t === "time" ? "time" : C.t === "num" ? "number" : "text";
    const ev = (type === "text" || type === "number") ? "oninput" : "onchange";
    return `<td><input type="${type}" value="${qhEsc(v)}" style="min-width:${type === "text" ? 110 : 70}px" ${ev}="qhRow('${T.k}',${i},'${C.k}',this.value)"></td>`;
  };
  const tools = [
    T.preset && T.preset !== "erp" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="qhRowsPreset('${T.k}')">↻ Standard list</button>` : "",
    T.load === "assets" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="qhRowsLoad('${T.k}')">⬇ From Assets</button>` : "",
    T.load === "asbuilt" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="qhRowsLoad('${T.k}')">⬇ As-built drawings</button>` : "",
  ].filter(Boolean).join("");
  return `<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${qhEsc(T.lb)}
      <span style="font-size:10.5px;color:var(--muted);font-weight:500">${rows.length || "no"} ${rows.length === 1 ? "row" : "rows"}</span>
      <span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">${tools}</span></div>
    <div style="overflow-x:auto"><table class="tbl" style="width:100%;font-size:12px">
      <thead><tr>${T.cols.map(C => `<th style="text-align:left;white-space:nowrap">${qhEsc(C.lb)}</th>`).join("")}<th></th></tr></thead>
      <tbody>${rows.map((r, i) => `<tr>${T.cols.map(C => cell(C, r, i)).join("")}
        <td><button type="button" class="btn btn-sm btn-secondary" title="Remove row" onclick="qhRowDel('${T.k}',${i})">×</button></td></tr>`).join("")
        || `<tr><td colspan="${T.cols.length + 1}" style="color:var(--muted);padding:10px">Nothing yet.</td></tr>`}</tbody>
    </table></div>
    <button type="button" class="btn btn-sm btn-secondary" style="margin-top:8px" onclick="qhRowAdd('${T.k}')">${qhEsc(T.add || "+ Add row")}</button>
  </div>`;
}
function _qhPhotosHTML(rec, ro){
  const ph = rec.photos || [];
  if(ro && !ph.length) return "";
  return `<div class="card"><div class="sec-hdr">\u{1F4F7} Photos <span style="font-size:10.5px;color:var(--muted);font-weight:500">${ph.length} of ${QH_MAX_PHOTOS}</span></div>
    ${photoCardsHTML(ph, {ro, open:i => `qhPhotoOpen(${i})`, del:ro ? null : i => `qhPhotoDel(${i})`, set:i => `qhPhotoCap(${i},this.value);phCapRoom(this)`})}
    ${ro || ph.length >= QH_MAX_PHOTOS ? "" : `<label class="btn btn-sm btn-secondary" style="margin-top:8px;display:inline-block;cursor:pointer">+ Add photos
      <input type="file" accept="image/*" multiple style="display:none" onchange="qhPhotoAdd(this)"></label>`}
  </div>`;
}
function _qhFilesHTML(rec, ro, rid){
  const fl = rec.files || [];
  if(ro && !fl.length) return "";
  const kb = n => n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB";
  return `<div class="card"><div class="sec-hdr">\u{1F4CE} Attached files <span style="font-size:10.5px;color:var(--muted);font-weight:500">PDF, pictures, Word or Excel · up to ${QH_MAX_FILE_MB} MB each</span></div>
    ${fl.map((x, i) => `<div style="display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line)">
      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${qhEsc(x.name)}</span>
      <span style="font-size:10.5px;color:var(--muted)">${kb(x.size || 0)}</span>
      <button type="button" class="btn btn-sm btn-secondary" onclick="qhFileOpen('${qhEsc(rid || "")}','${qhEsc(x.fid)}')">Open</button>
      ${ro ? "" : `<button type="button" class="btn btn-sm btn-secondary" onclick="qhFileRemove(${i})">×</button>`}
    </div>`).join("") || '<div style="color:var(--muted);font-size:12px">No files yet.</div>'}
    ${ro ? "" : `<label class="btn btn-sm btn-secondary" style="margin-top:8px;display:inline-block;cursor:pointer">+ Attach a file
      <input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx,.csv,.txt" style="display:none" onchange="qhFileAdd(this)"></label>`}
  </div>`;
}
function _qhSigsHTML(rec, ro){
  const K = qhKind(rec.kind) || {};
  if(!(K.sg || []).length) return "";
  if(ro){
    const s = (K.sg || []).filter(([slot]) => rec.sigs && rec.sigs[slot] && (rec.sigs[slot].img || rec.sigs[slot].name));
    if(!s.length) return "";
    return `<div class="card"><div class="sec-hdr">✍️ Signatures</div><div style="display:flex;gap:10px;flex-wrap:wrap">
      ${s.map(([slot, lb]) => { const g = rec.sigs[slot]; return `<div style="border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-width:150px">
        <div style="font-size:10.5px;color:var(--muted)">${qhEsc(lb)}</div><div style="font-weight:700">${qhEsc(g.name || "")}</div>
        ${g.img ? `<img src="${qhEsc(g.img)}" alt="signature" style="max-height:48px;max-width:180px;margin-top:4px">` : ""}
        ${g.at ? `<div style="font-size:10px;color:var(--muted)">${qhEsc(qhFmtDT(g.at))}</div>` : ""}</div>`; }).join("")}
    </div></div>`;
  }
  return `<div class="card"><div class="sec-hdr">✍️ Signatures</div>
    ${(K.sg || []).map(([slot, lb]) => `<div class="field" style="margin-bottom:6px"><label>${qhEsc(lb)} — name</label>
      <input value="${qhEsc((rec.sigs[slot] || {}).name || "")}" list="qhPeople" oninput="qhSigName('${slot}',this.value)"></div>
      ${signaturePad(qhSigKey(slot), lb, "Each person signs for themselves, in their own hand")}`).join("")}
  </div>`;
}
function qhPeopleList(){
  const names = new Set();
  try{ (typeof allEmployees === "function" ? allEmployees() : []).forEach(n => n && names.add(String(n))); }catch(e){}
  return `<datalist id="qhPeople">${Array.from(names).sort().map(n => `<option value="${qhEsc(n)}">`).join("")}</datalist>`;
}

function _qhEditHTML(){
  const rec = window._qh.rec, K = qhKind(rec.kind);
  if(!K) return `<div class="card"><div class="empty">Unknown record type.</div></div>`;
  const projects = qhProjects();
  const appr = qhCanApprove();
  const st = rec.status || "draft";
  return `${qhPeopleList()}<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${K.ic} ${window._qh.id ? "Edit" : "New"} · ${qhEsc(K.lb)}
      ${rec.ref ? `<span style="font-size:11px;color:var(--muted)">${qhEsc(rec.ref)}</span>` : ""} ${qhBadge(rec)}
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="qhBack()">Cancel</button></div>
    <div style="font-size:10.5px;color:var(--muted);margin:-4px 0 8px">${qhEsc(K.clause)}</div>
    <div class="form-grid">
      <div class="field" style="grid-column:1/-1"><label>Title <span class="req">*</span></label>
        <input value="${qhEsc(rec.title)}" oninput="qhSet('title',this.value)" placeholder="${qhEsc(K.tph || "")}"></div>
      <div class="field"><label>Project${K.co ? "" : ' <span class="req">*</span>'}</label>
        <select onchange="qhSet('project',this.value)">
          <option value="">${K.co ? "Company-wide / office" : "— select —"}</option>
          ${projects.map(p => `<option value="${qhEsc(p)}" ${rec.project === p ? "selected" : ""}>${qhEsc(p)}</option>`).join("")}
          ${rec.project && !projects.includes(rec.project) ? `<option value="${qhEsc(rec.project)}" selected>${qhEsc(rec.project)}</option>` : ""}</select></div>
      <div class="field"><label>Site / area</label><input value="${qhEsc(rec.site)}" oninput="qhSet('site',this.value)" placeholder="e.g. Building A, Level 2"></div>
      <div class="field"><label>Date <span class="req">*</span></label><input type="date" value="${qhEsc(rec.date)}" onchange="qhSet('date',this.value)"></div>
    </div>
  </div>
  ${(K.f || []).length ? `<div class="card"><div class="sec-hdr">Details</div><div class="form-grid">${K.f.map(F => _qhFieldHTML(F, rec)).join("")}</div></div>` : ""}
  ${(K.tb || []).map(T => _qhTableHTML(T, rec)).join("")}
  ${K.ph ? _qhPhotosHTML(rec, false) : ""}
  ${K.fi ? _qhFilesHTML(rec, false, rec._id) : ""}
  ${_qhSigsHTML(rec, false)}
  <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">
    <button type="button" class="btn btn-secondary" onclick="qhSave('draft')">Save draft</button>
    ${st !== "approved" ? `<button type="button" class="btn" onclick="qhSave('submitted')">${rec.kind === "ptw" ? "Issue the permit" : "Submit for approval"}</button>` : ""}
    ${appr ? `<button type="button" class="btn" style="background:#2E7D32;color:#fff;border:none" onclick="qhSave('approved')">${qhEsc(((K.st || {}).approved || "Approved").replace(/^Closed out$/, "Close out").replace(/^Closed$/, "Close").replace(/^Approved$/, "Approve"))}</button>` : ""}
    <div style="flex-basis:100%;font-size:10.5px;color:var(--muted);line-height:1.6">A draft is not counted until it is submitted. Submitted records wait for a QHSE approver; once approved they are read-only.</div>
  </div>`;
}

function _qhViewHTML(){
  const r = qhRecords().find(x => x.id === window._qh.id);
  if(!r) return `<div class="card"><div class="empty">This record is no longer here.</div><button type="button" class="btn btn-sm btn-secondary" onclick="qhGo('list')">Back to records</button></div>`;
  const K = qhKind(r.kind) || {f:[], tb:[], lb:r.kind, ic:"", clause:""};
  const rec = Object.assign({f:{}, rows:{}, photos:[], files:[], sigs:{}}, r);
  const appr = qhCanApprove(), canEdit = qhCanEdit() && r.status !== "approved";
  const issues = typeof qhIssuesOf === "function" ? qhIssuesOf(r) : [];
  return `<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${K.ic} ${qhEsc(r.ref || "")} ${qhBadge(r)}
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="qhGo('list')">← Records</button></div>
    <div style="font-size:15px;font-weight:700;margin:2px 0 4px">${qhEsc(r.title)}</div>
    <div style="font-size:11.5px;color:var(--muted);line-height:1.7">${qhEsc(K.lb)} · ${qhEsc(r.project || "Company-wide / office")}${r.site ? " · " + qhEsc(r.site) : ""} · ${qhEsc(qhFmtDate(r.date))}<br>
      Prepared by ${qhEsc(r.byName || r.by || "—")}${r.apprBy ? ` · ${qhEsc(qhStatusLb(r))} by ${qhEsc(r.apprBy)} on ${qhEsc(qhFmtDT(r.apprAt))}` : ""}<br>${qhEsc(K.clause)}</div>
    ${issues.length ? `<div style="margin-top:8px;background:#FFF3E0;color:#8A4B00;border-radius:8px;padding:8px 10px;font-size:12px;line-height:1.6">${issues.map(i => "⚠ " + qhEsc(i)).join("<br>")}</div>` : ""}
    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:10px">
      ${canEdit ? `<button type="button" class="btn btn-sm" onclick="qhEdit('${qhEsc(r.id)}')">✏️ Edit</button>` : ""}
      ${appr && r.status !== "approved" ? `<button type="button" class="btn btn-sm" style="background:#2E7D32;color:#fff;border:none" onclick="qhApprove('${qhEsc(r.id)}')">✔ ${qhEsc(((K.st || {}).approved || "Approved").replace(/^Closed out$/, "Close out").replace(/^Closed$/, "Close").replace(/^Approved$/, "Approve"))}</button>` : ""}
      ${appr && r.status === "approved" ? `<button type="button" class="btn btn-sm btn-secondary" onclick="qhReopen('${qhEsc(r.id)}')">↩ Reopen</button>` : ""}
      ${appr ? `<button type="button" class="btn btn-sm btn-secondary" style="color:#C62828" onclick="qhDel('${qhEsc(r.id)}')">Delete</button>` : ""}
    </div>
  </div>
  <div class="card"><div class="sec-hdr">Export this record</div>
    ${rptFormatToggle(true)}
    <button type="button" class="btn" style="width:100%" onclick="qhExportRecord('${qhEsc(r.id)}')">${_fmtIcon()} Export ${qhEsc(r.ref || "record")} as ${_fmtName()}</button>
    <div style="font-size:10.5px;color:var(--muted);margin-top:6px;line-height:1.6">The document carries the record's own number. Word is a real .docx file with the photos and signatures in it.</div>
  </div>
  ${(K.f || []).length ? `<div class="card"><div class="sec-hdr">Details</div><div class="form-grid">${K.f.map(F => _qhFieldHTML(F, rec, true)).join("")}</div></div>` : ""}
  ${(K.tb || []).map(T => {
    const rows = rec.rows[T.k] || [];
    if(!rows.length) return "";
    return `<div class="card"><div class="sec-hdr">${qhEsc(T.lb)}</div><div style="overflow-x:auto"><table class="tbl" style="width:100%;font-size:12px">
      <thead><tr>${T.cols.map(C => `<th style="text-align:left">${qhEsc(C.lb)}</th>`).join("")}</tr></thead>
      <tbody>${rows.map(row => `<tr>${T.cols.map(C => {
        const t = qhCellText(C, row, rec);
        const col = /^(Fail|No|Over limit|Below limit|Open)$/.test(t) ? "color:#C62828;font-weight:700" : /^(Pass|Yes|Within limit|Done)$/.test(t) ? "color:#2E7D32;font-weight:700" : "";
        return `<td style="${col}">${qhEsc(t)}</td>`; }).join("")}</tr>`).join("")}</tbody></table></div></div>`;
  }).join("")}
  ${K.ph ? _qhPhotosHTML(rec, true) : ""}
  ${K.fi ? _qhFilesHTML(rec, true, r.id) : ""}
  ${_qhSigsHTML(rec, true)}`;
}

function qhFiltered(){
  const f = window._qh.filter || {};
  const q = String(f.q || "").trim().toLowerCase();
  return qhRecords().filter(r => {
    if(f.only) return f.only.includes(r.id);                       // v347: the records behind one item of Audit readiness
    if(f.kind && r.kind !== f.kind && !(f.kind === "_qc" && (qhKind(r.kind) || {}).g === "qc") && !(f.kind === "_hse" && (qhKind(r.kind) || {}).g === "hse")) return false;
    if(f.project === "__co" && r.project) return false;
    if(f.project && f.project !== "__co" && r.project !== f.project) return false;
    if(f.status && r.status !== f.status) return false;
    if(q && ![r.ref, r.title, r.project, r.site, r.byName].some(x => String(x || "").toLowerCase().includes(q))) return false;
    return true;
  }).sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")) || String(b.ref || "").localeCompare(String(a.ref || "")));
}

function _qhListHTML(){
  const f = window._qh.filter || {}, list = qhFiltered(), projects = qhProjects();
  const kindOpts = [["", "All types"], ["_qc", "— All Operations & QC —"], ["_hse", "— All HSE —"]]
    .concat(Object.keys(QH_KINDS).map(k => [k, QH_KINDS[k].ic + " " + QH_KINDS[k].lb]));
  const sel = (k, opts, cur) => `<select onchange="qhFilter('${k}',this.value)">${opts.map(o => `<option value="${qhEsc(o[0])}" ${String(cur || "") === o[0] ? "selected" : ""}>${qhEsc(o[1])}</option>`).join("")}</select>`;
  const regKind = f.kind && qhKind(f.kind) ? f.kind : "";
  return `<div class="card">
    <div class="sec-hdr" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">\u{1F4DA} Records
      <span style="font-size:11px;color:var(--muted);font-weight:500">${list.length} shown</span>
      <button type="button" class="btn btn-sm btn-secondary" style="margin-left:auto" onclick="qhGo('home')">← QHSE / ISO</button></div>
    <div class="form-grid">
      <div class="field"><label>Type</label>${sel("kind", kindOpts, f.kind)}</div>
      <div class="field"><label>Project</label>${sel("project", [["", "All projects"], ["__co", "Company-wide / office"]].concat(projects.map(p => [p, p])), f.project)}</div>
      <div class="field"><label>Status</label>${sel("status", [["", "Any status"], ["draft", "Draft"], ["submitted", "Submitted / issued"], ["approved", "Approved / closed"]], f.status)}</div>
      <div class="field"><label>Search</label><input value="${qhEsc(f.q || "")}" placeholder="Number, title, site…" oninput="qhSearch(this.value)"></div>
    </div>
    ${regKind ? `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px">
      <button type="button" class="btn btn-sm" onclick="qhNew('${regKind}')">+ New ${qhEsc(QH_KINDS[regKind].lb.toLowerCase())}</button></div>` : ""}
  </div>
  <div class="card">${list.map(r => { const K = qhKind(r.kind) || {}; return `<div onclick="qhOpen('${qhEsc(r.id)}')" style="cursor:pointer;display:flex;gap:10px;align-items:flex-start;padding:9px 2px;border-bottom:1px solid var(--line)">
      <div style="font-size:20px;line-height:1">${K.ic || "\u{1F4C4}"}</div>
      <div style="flex:1;min-width:0"><div style="font-weight:700;overflow:hidden;text-overflow:ellipsis">${qhEsc(r.title || "(untitled)")}</div>
        <div style="font-size:11px;color:var(--muted);line-height:1.6">${qhEsc(r.ref || "")} · ${qhEsc(K.lb || r.kind)} · ${qhEsc(r.project || "Company-wide")} · ${qhEsc(qhFmtDate(r.date))}</div></div>
      ${qhBadge(r)}</div>`; }).join("") || `<div class="empty">No records match.${qhCanEdit() ? " Start one from the QHSE / ISO page." : ""}</div>`}
  </div>
  <div class="card"><div class="sec-hdr">Export this list as a register</div>
    ${rptFormatToggle(true)}
    <button type="button" class="btn" style="width:100%" ${list.length ? "" : "disabled"} onclick="qhExportRegister()">${_fmtIcon()} Export ${list.length} ${list.length === 1 ? "record" : "records"} as ${_fmtName()}</button>
  </div>`;
}

function _qhHomeHTML(){
  const recs = qhRecords();
  const cnt = k => recs.filter(r => r.kind === k).length;
  const waiting = recs.filter(r => r.status === "submitted").length;
  const tile = k => { const K = QH_KINDS[k]; return `<button type="button" class="btn btn-secondary" style="display:flex;flex-direction:column;align-items:flex-start;gap:2px;padding:10px;text-align:left;height:auto;white-space:normal" onclick="qhNew('${k}')">
      <span style="font-size:18px">${K.ic}</span><span style="font-weight:700;font-size:12px;line-height:1.3">${qhEsc(K.lb)}</span>
      <span style="font-size:10px;opacity:.88">${cnt(k)} on record</span></button>`; };
  const group = g => `<div class="card"><div class="sec-hdr">${qhEsc((QH_GROUPS.find(x => x[0] === g) || [g, g])[1])} · new record</div>
    <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px">${Object.keys(QH_KINDS).filter(k => QH_KINDS[k].g === g).map(tile).join("")}</div></div>`;
  const denied = window._syncDenied && window._syncDenied.qhse;
  return `${typeof _rptHero === "function" ? _rptHero("\u{1F9BA}", "QHSE / ISO records", "The evidence an ISO 9001, 14001 and 45001 auditor asks for, recorded as the work happens", "linear-gradient(135deg,#1B5E20,var(--t03308B,#03308B))") : ""}
  ${denied ? `<div class="card" style="background:#FDECEA;color:#C62828">The database refused the QHSE records. The Firestore rules v70 have to be published before this section works.</div>` : ""}
  <div class="card" style="display:flex;gap:8px;flex-wrap:wrap">
    <button type="button" class="btn" style="flex:1;min-width:150px" onclick="qhGo('dash')">\u{1F6A6} Audit readiness</button>
    <button type="button" class="btn btn-secondary" style="flex:1;min-width:150px" onclick="qhGo('list','')">\u{1F4DA} All records (${recs.length})</button>
    <button type="button" class="btn btn-secondary" style="flex:1;min-width:150px" onclick="qhGo('actions')">\u{1F4CC} Open actions</button>
    <button type="button" class="btn btn-secondary" style="flex:1;min-width:150px" onclick="qhGo('pack')">\u{1F4E6} Audit pack</button>
    ${waiting ? `<div style="flex-basis:100%;font-size:12px;color:var(--s1565C0,#1565C0)">${waiting} ${waiting === 1 ? "record waits" : "records wait"} for approval. <a href="#" style="color:var(--s1565C0,#1565C0);font-weight:700" onclick="qhShowWaiting();return false">Show them</a></div>` : ""}
  </div>
  ${group("qc")}${group("hse")}${group("gen")}`;
}

function renderQhse(){
  if(!qhCanEdit()) return `<div class="card"><div class="empty">QHSE / ISO records are open to the people an admin gives the QHSE permission to.</div></div>`;
  if(!Array.isArray(state.qhse)){
    subscribeQhse();
    return `<div class="card"><div class="empty">Loading QHSE records…</div></div>`;
  }
  const q = window._qh;
  try{
    if(q.view === "edit" && q.rec) return _qhEditHTML();
    if(q.view === "view" && q.id) return _qhViewHTML();
    if(q.view === "list") return _qhListHTML();
    if(q.view === "dash" && typeof renderQhseDash === "function") return renderQhseDash();
    if(q.view === "actions" && typeof renderQhseActions === "function") return renderQhseActions();
    if(q.view === "pack" && typeof renderQhsePack === "function") return renderQhsePack();
  }catch(e){
    console.warn("QHSE screen:", e);
    return `<div class="card"><div class="empty">This screen could not be drawn (${qhEsc(e && e.message)}).</div><button type="button" class="btn btn-sm btn-secondary" onclick="qhGo('home')">Back</button></div>`;
  }
  return _qhHomeHTML();
}

// ── Documents: one model, written out as HTML (PDF, Excel) or .docx (Word) ──
// blocks: {t:"h", text} heading · {t:"p", text} paragraph · {t:"kv", rows}
// label/value pairs · {t:"tbl", head, rows} table · {t:"img", items:[{data,
// cap}]} pictures · {t:"sig", items:[{label, name, img, at}]} · {t:"pb"} page break
function qhRecordBlocks(r, opts){
  const o = opts || {};
  const K = qhKind(r.kind) || {f:[], tb:[], lb:r.kind, clause:""};
  const rec = Object.assign({f:{}, rows:{}, photos:[], files:[], sigs:{}}, r);
  const B = [];
  if(o.heading) B.push({t:"h", text:(r.ref ? r.ref + " · " : "") + (r.title || K.lb), lvl:2});
  B.push({t:"kv", rows:[
    ["Record", K.lb], ["Number", r.ref || ""], ["Title", r.title || ""],
    ["Project", r.project || "Company-wide / office"], ["Site / area", r.site || ""], ["Date", qhFmtDate(r.date)],
    ["Status", qhStatusLb(r)], ["Prepared by", r.byName || r.by || ""],
    [qhStatusLb({kind:r.kind, status:"approved"}) + " by", r.apprBy ? r.apprBy + " · \u200E" + qhFmtDT(r.apprAt) : ""],      // v347: \u200E keeps the date together after an Arabic name
    ["Standard", K.clause || ""],
  ].filter(x => String(x[1] || "") !== "")});
  const fr = (K.f || []).map(F => [F.lb, qhFieldText(F, rec)]).filter(x => x[1] !== "");
  if(fr.length){ B.push({t:"h", text:"Details", lvl:3}); B.push({t:"kv", rows:fr}); }
  (K.tb || []).forEach(T => {
    const rows = rec.rows[T.k] || [];
    if(!rows.length) return;
    B.push({t:"h", text:T.lb, lvl:3});
    B.push({t:"tbl", head:T.cols.map(C => C.lb), rows:rows.map(row => T.cols.map(C => qhCellText(C, row, rec)))});
  });
  if(o.photos !== false && (rec.photos || []).length){
    B.push({t:"h", text:"Photos", lvl:3});
    B.push({t:"img", items:rec.photos.map(p => ({data:p.data, cap:p.cap || ""}))});
  }
  if((rec.files || []).length){
    B.push({t:"h", text:"Attached files", lvl:3});
    B.push({t:"tbl", head:["File", "Size", "Attached"], rows:rec.files.map(x => [x.name, x.size >= 1048576 ? (x.size / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round((x.size || 0) / 1024)) + " KB", qhFmtDT(x.at)])});
  }
  const sg = (K.sg || []).filter(([slot]) => rec.sigs[slot] && (rec.sigs[slot].img || rec.sigs[slot].name));
  if(sg.length){
    B.push({t:"h", text:"Signatures", lvl:3});
    B.push({t:"sig", items:sg.map(([slot, lb]) => ({label:lb, name:rec.sigs[slot].name || "", img:rec.sigs[slot].img || "", at:rec.sigs[slot].at ? qhFmtDT(rec.sigs[slot].at) : ""}))});
  }
  return B;
}
function qhBlocksHTML(blocks){
  const t = s => qhEsc(s).replace(/\n/g, "<br>");
  let n = 0;
  return (blocks || []).map(b => {
    if(b.t === "h"){
      if((b.lvl || 1) <= 2){ n++; return `<div class="ksec"><span class="kbad">${String(n).padStart(2, "0")}</span><h3>${t(b.text)}</h3></div>`; }
      return `<div class="ksub" style="font-size:11pt;font-weight:700;color:#03308B;margin:14px 0 4px;page-break-after:avoid">${t(b.text)}</div>`;   // v342: "ksub" — the Excel export names each table by it
    }
    if(b.t === "p") return `<p style="margin:6px 0;${b.small ? "font-size:9pt;color:#6B7B8F" : ""}">${t(b.text)}</p>`;
    if(b.t === "pb") return `<div style="page-break-after:always;break-after:page"></div>`;
    if(b.t === "kv") return `<table><tbody>${(b.rows || []).map(r => `<tr><td style="width:32%;font-weight:700;color:#03308B">${t(r[0])}</td><td>${t(r[1])}</td></tr>`).join("")}</tbody></table>`;
    if(b.t === "tbl") return `<table><thead><tr>${(b.head || []).map(h => `<th>${t(h)}</th>`).join("")}</tr></thead><tbody>${(b.rows || []).map(r => `<tr>${r.map(c => `<td>${t(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    if(b.t === "img") return rptPhotosHTML((b.items || []).filter(i => /^data:image\//.test(String(i.data || ""))), "", {per:2});      // v348: number and comment under each, as in every report
    if(b.t === "sig") return `<table style="page-break-inside:avoid"><tbody><tr>${(b.items || []).map(s => `<td style="vertical-align:top;border:1px solid #ccc;padding:10px"><div style="font-size:8.5pt;color:#6B7B8F">${t(s.label)}</div> <strong>${t(s.name)}</strong>
      ${/^data:image\//.test(String(s.img || "")) ? `<div><img src="${qhEsc(s.img)}" style="max-height:50px;max-width:180px"></div>` : `<div style="height:40px"></div>`}
      <div style="border-top:1px solid #999;font-size:8.5pt;color:#666">${s.at ? "Signed " + t(s.at) : "Date &amp; signature"}</div></td>`).join("")}</tr></tbody></table>`;
    return "";
  }).join("");
}

// Write a document in the chosen format. refNo is already issued.
async function qhExportDoc(refNo, title, periodLabel, blocks, meta){
  const fmt = window._rptFormat || "pdf";
  if(fmt === "word"){
    if(typeof qhDocxBuild !== "function") return toast("⚠ The Word writer is still loading — try again in a moment");
    const blob = qhDocxBuild({refNo, title, period:periodLabel, blocks, project:(meta && meta.project) || ""});
    qhDownload(blob, qhSafeName(refNo + " " + title) + ".docx");
    toast(refNo + " ✓ Word document saved");
    return;
  }
  const body = qhBlocksHTML(blocks);
  if(fmt === "excel") return downloadReportExcel(refNo, title, body, periodLabel);
  const html = buildReportHTML(qhEsc(refNo), qhEsc(title), qhEsc(periodLabel), body, (meta && meta.project) || "", meta && meta.word);
  docShow(docOpen(title, "Preparing the document\u2026"), typeof rptTail === "function" ? rptTail(html) : html);   // v344: inside the app, no window to be blocked. v370: rptTail, so that the closing strip is never alone on the last page (the other reports have it since v349)
}
function qhLogExport(refNo, reportType, meta){
  try{
    const {db, collection, addDoc} = window.__fb || {};
    if(!db || !addDoc) return;
    addDoc(collection(db, "reportLog"), {
      refNo, reportType, prefix:String(refNo).split("-")[0] || "", qhse:true,
      exportedBy:(state.user && state.user.email) || "", exportedByName:qhMe(),
      period:"", project:(meta && meta.project) ? String(meta.project) : "", client:"", at:qhNow(),
    }).catch(() => {});
  }catch(e){}
}
window.qhExportRecord = async function(id){
  const r = qhRecords().find(x => x.id === id);
  if(!r) return toast("Record not found");
  const K = qhKind(r.kind) || {doc:"QHSE RECORD"};
  qhLogExport(r.ref, "QHSE_RECORD", {project:r.project});
  await qhExportDoc(r.ref || "QHSE", K.doc, qhFmtDate(r.date), qhRecordBlocks(r), {project:r.project, word:"Date"});
};
// The list as a register: one line per record, with the fields that matter.
window.qhExportRegister = async function(){
  const list = qhFiltered();
  if(!list.length) return toast("Nothing to export");
  const f = window._qh.filter || {};
  const K = qhKind(f.kind);
  const proj = f.project === "__co" ? "Company-wide / office" : (f.project || "All projects");
  const refNo = await generateRefNo("QHSE_REGISTER", {project:f.project && f.project !== "__co" ? f.project : ""});
  // v370: a list narrowed by status, group or search was printed as the whole register
  const group = f.only ? "Records of one item of Audit readiness" : {_qc:"Operations & QC records", _hse:"HSE records"}[f.kind];
  const blocks = [
    {t:"kv", rows:[["Register", group || (K ? K.lb : "QHSE / ISO records")], ["Project", proj], ["Records", String(list.length)]].concat(f.only ? [] : [
      ["Only status", {draft:"Draft", submitted:"Submitted / issued", approved:"Approved / closed"}[f.status] || ""], ["Only with", String(f.q || "").trim()]].filter(x => x[1]))},
    {t:"tbl", head:["Number", "Date", "Type", "Title", "Project", "Site", "Status", "Prepared by", "Approved by"],
      rows:list.map(r => [r.ref || "", qhFmtDate(r.date), (qhKind(r.kind) || {}).lb || r.kind, r.title || "", r.project || "Company-wide", r.site || "", qhStatusLb(r), r.byName || "", r.apprBy || ""])},
  ];
  if(f.kind === "cal"){
    blocks.push({t:"h", text:"Calibration status today", lvl:3});
    blocks.push({t:"tbl", head:["Instrument", "Serial", "Certificate", "Calibrated", "Due", "Status"],
      rows:list.map(r => [r.title || "", (r.f || {}).serial || "", (r.f || {}).cert || "", qhFmtDate((r.f || {}).cdate), qhFmtDate((r.f || {}).due), qhCalStatus(r).lb])});
  }
  await qhExportDoc(refNo, (K ? K.lb : "QHSE register").toUpperCase(), proj, blocks, {project:f.project === "__co" ? "" : f.project, word:"For"});
};

Object.assign(window, {QH_ITEMS, QH_KINDS, QH_STATUS, QH_GROUPS, qhKind, qhRecords, qhStatusLb, qhCalStatus, qhCalLabel,
  qhFieldText, qhCellText, qhFmtDate, qhFmtDT, qhEsc, qhCanApprove, qhCheck, qhClean, qhBlank, qhPreset, qhRaScore, qhMonEval,
  qhNowLocal, qhRecordBlocks, qhBlocksHTML, qhExportDoc, qhLogExport, qhDownload, qhSafeName, qhFiltered, qhFilePut, qhFileGet, qhFileDel,
  qhDataUrlBlob, qhNextRef, subscribeQhse, renderQhse});

// The part may load after sign-in has already set up the listeners.
try{ if(state && state.initialized && state.profile) subscribeQhse(); }catch(e){}
// v324: one save at a time (see oneSaveWrap in 01-core.js)
oneSaveWrap(["qhSave", "qhApprove", "qhReopen"]);
// v347: a second tap while the number was awaited took another number and made a second file
oneSaveWrap(["qhExportRegister"]);
