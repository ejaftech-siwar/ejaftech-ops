// Pictures of the screens of the drawing part at the width of a phone, and what is wider than it.
// It runs inside the page; start it with
//   OUT=folder node tests/tools/run-in-app.cjs tests/tools/pictures.js [plan | 3d | me]
// Everything in the pictures is invented. The check on GitHub keeps them for some days (Actions, the run, Artifacts).
// What it returns: the pictures it took, "wide": what is wider than the screen, "cut": words that do not fit their place, "small": buttons under 28 px.
const out={shots:[],wide:[],cut:[],small:[],errs:[]},zzz=ms=>new Promise(r=>setTimeout(r,ms));let last='';
window.addEventListener('error',e=>out.errs.push(last+' | '+String(e.error&&e.error.stack||e.message).slice(0,300)));window.addEventListener('unhandledrejection',e=>out.errs.push(last+' | '+String(e.reason&&e.reason.stack||e.reason).slice(0,300)));
state.profile={id:'u1',uid:'u1',employeeName:'Test Person',role:'admin',email:'t@example.com'};state.initialized=true;window._bootSettled=true;for(const k of ['users','daily','projects','clients','devices','tasks','locations','incidents'])if(!Array.isArray(state[k]))state[k]=[];
window.confirm=()=>true;window.alert=()=>{};window.prompt=()=>'1';window.open=()=>null;
const vis=e=>e.isConnected&&e.offsetParent!==null&&getComputedStyle(e).visibility!=='hidden',nm=e=>e.tagName.toLowerCase()+(e.className&&e.className.baseVal==null?'.'+String(e.className).trim().split(/\s+/).slice(0,2).join('.'):'')+' "'+e.textContent.trim().replace(/\s+/g,' ').slice(0,36)+'"';
// what does not fit: only what no row that rolls sideways holds
const rolls=e=>{for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){const o=getComputedStyle(p).overflowX;if((o==='auto'||o==='scroll')&&p.scrollWidth>p.clientWidth+1)return true}return false};
const look=(n,root)=>{const W=innerWidth,add=(k,t)=>{if(out[k].length<60&&!out[k].some(q=>q.endsWith(t)))out[k].push(n+' | '+t)};for(const e of (root||document.body).querySelectorAll('*')){if(!vis(e)||e.closest('svg,canvas'))continue;const r=e.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)continue;if(r.right>W+1.5&&!rolls(e))add('wide',nm(e)+' to '+Math.round(r.right));
  if(/^(BUTTON|SPAN|B|LABEL|EM|I|DIV|SUMMARY)$/.test(e.tagName)&&!e.children.length&&e.textContent.trim()&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0&&getComputedStyle(e).overflow!=='visible'&&!rolls(e))add('cut',nm(e));if(e.tagName==='BUTTON'&&Math.min(r.width,r.height)<28)add('small',nm(e)+' '+Math.round(r.width)+'×'+Math.round(r.height))}};
const pic=async(n,sel)=>{last=n;await zzz(260);look(n,sel&&document.querySelector(sel));await shot(n);out.shots.push(n)};
// a window that is longer than the screen: one picture for each screenful, up to so many
const long=async(n,max)=>{const b=document.querySelector('#dwSheet .dw-body')||document.querySelector('#dwSheet');if(!b)return out.errs.push(n+' | no window');b.scrollTop=0;for(let i=0;i<(max||6);i++){await pic(n+(i?'-'+(i+1):''),'#dwSheet');const y=b.scrollTop;b.scrollTop=y+b.clientHeight-60;await zzz(60);if(b.scrollTop<=y+4)break}};
const open=async D=>{state.drawings=D;state.tab='Drawings';renderApp();await dwOpen(D[0].id);await zzz(500);return _dwE.d},sel=(t,id)=>{_dwE.sel={t,id};dwEdRenderSel();dwEdPanel()};
const suite=(nd,np,f)=>{const sp=spNew(nd,np);if(f)f(sp);const R=dwTplFloors({ty:'suite',sp}),D=_dwTpDocs(R,{nm:'Sample building',no:'DWG-1',paper:'A2',project:'P'});D.forEach(x=>{_dwDefaults(x);delete x._ok});return D};
const mod=mo=>sp=>{const r=spAll(sp).find(q=>q.k==='dc');r.mo=mo;dmPicked(r)};
if(!ARG||ARG==='plan'){
  state.tab='Drawings';renderApp();await zzz(300);dwTplOpen({});dwTpType('suite');await zzz(500);await long('planner',7);spStep('dc',1);spStep('pw',1);await zzz(500);_spE.open={rk:true};spGo(spAll(_spE.sp).find(r=>r.k==='dc').id);await long('planner-three',4);{const r=spAll(_spE.sp).find(q=>q.k==='pw');_spE.open={pw:true,arch:true};spGo(r.id);await long('planner-power',5)}dwSheetClose();
  const d=await open(suite(2,1));await pic('plan');const dc=d.rooms.find(r=>r.use==='dc'),pw=d.rooms.find(r=>r.use==='pw'),rk=d.items.find(i=>i.k==='dc_rack');sel('room',dc.id);await pic('room');sel('item',rk.id);await pic('rack');_dwE.sel=null;dwEdPanel();
  dwFeedOpen();await long('feeds',2);dwFeedFold(dc.id,true);await long('feeds-room',3);dwSheetClose();dwRmdOpen(dc.id);await long('roomdata',6);dwRmdGo(pw.id);await long('roomdata-power',5);dwSheetClose();spRoomOpen(pw.id);await long('fitout',3);dwSheetClose();for(const k of ['feeds','rdata']){dwMepSheetOpen(k);await zzz(400);await pic('sheet-'+k);try{docClose()}catch(e){}try{dwSheetClose()}catch(e){}}
  const x=__mk({id:'mm',title:'Module',items:[it('m1','dc_mod',0,0,0,{mo:'hw2000d',nr:8,kva:120,nb:1})]}),m=await open([x]);dwFit&&dwFit();await pic('module');sel('item','m1');await pic('module-panel');const pn=document.getElementById('dwPanel');if(pn){pn.scrollTop=pn.clientHeight-40;await pic('module-panel-2');pn.scrollTop=9999;await pic('module-panel-3')}
}
if(!ARG||ARG==='3d'){
  const see=async(n,D,f)=>{await open(D);await dw3dOpen();if(!await wait(()=>_dw3&&_dw3.root&&_dw3.dv&&_dw3.dv.up,40000))return out.errs.push(n+' | 3D did not open');await zzz(1500);await pic(n);if(f)try{await f(D[0])}catch(e){out.errs.push(n+' | '+e.stack.slice(0,300))}try{dw3dClose(true)}catch(e){}await zzz(200)};
  await see('3d-suite',suite(2,1),async d=>{const w=async(n,use)=>{const r=d.rooms.find(q=>q.use===use);dwWalkOn();await zzz(400);const S=_dw3,W=S.walk,q=dwRoomInfo(d).get(r.id).poly,X=q.filter((v,i)=>!(i%2)),Y=q.filter((v,i)=>i%2);W.go=null;W.x=Math.min(...X)+.9-S.cx;W.y=Math.min(...Y)+.9-S.cy;W.a=Math.atan2(Math.max(...Y)-Math.min(...Y),Math.max(...X)-Math.min(...X));_dw3Apply();await zzz(1200);await pic(n)};await w('3d-datacentre','dc');await w('3d-power','pw')});
  await see('3d-module',[__mk({id:'mm',title:'Module',walls:[wl('w1',[-4,-3],[4,-3]),wl('w2',[4,-3],[4,3]),wl('w3',[4,3],[-4,3]),wl('w4',[-4,3],[-4,-3])],rooms:[{id:'r1',x:-3,y:-2.5,nm:'Hall',no:'1'}],items:[it('m1','dc_mod',0,0,0,{mo:'hw2000d',nr:8,kva:120,nb:1,op:1})]})]);
}
if(!ARG||ARG==='me'){
  await open3({id:'me1',walls:[wl('w1',[0,0],[8,0]),wl('w2',[8,0],[8,6]),wl('w3',[8,6],[0,6]),wl('w4',[0,6],[0,0])],rooms:[{id:'r1',x:4,y:3,nm:'Room',no:'1'}],items:[]});await zzz(600);dwWalkOn();await zzz(600);mwPanel();await wait(()=>_dw3.mw&&_dw3.mw.me&&_dw3.mw.me.fg,60000);await zzz(800);
  for(const [k] of MP_TAB){mpTab(k);await zzz(500);await pic('me-'+k)}for(const [i,c] of [{hair:'pomp',hairC:'black',beard:'trim',gl:'clear',glS:'slim',glF:'silver',top:'shirt',vest:'none'},{hair:'curly',beard:'none',gl:'clear',glS:'less',vest:'none',pants:'cargo'}].entries()){_dw3.mw.c=meCfg(c);mwMake(_dw3);mpTab('beard');await zzz(1200);await pic('me-look-'+(i+1));mpTab('body');await zzz(900);await pic('me-look-'+(i+1)+'-all')}
}
return out;
