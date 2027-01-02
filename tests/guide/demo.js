// Invented drawings for pictures of the guide. Runs in the page (Chromium) and in the local test page.
window.GD=(()=>{
  const prop=(k,p)=>Object.assign(dwDefaultProps(k)||{},p||{});
  // ── An office building with its low current systems ──
  function office(o){
    o=Object.assign({nf:3,nb:1,rf:true,L:36,W:18},o||{});
    const R=dwTplFloors({ty:'off',L:o.L,W:o.W,nf:o.nf,nb:o.nb,rf:o.rf}),F=_dwTpDocs(R,{nm:'Sample Tower',no:'ST-E',paper:'A1',project:'Sample Tower'});
    F.forEach(d=>{_dwDefaults(d);delete d._ok;d.client='Sample Client';d.rev='B';d.revs=[{r:'A',d:'2026-10-05',by:'Design office',desc:'Issued for review',app:'Engineering manager'},{r:'B',d:'2026-11-12',by:'Design office',desc:'Issued for construction',app:'Engineering manager'}]});
    F.forEach(d=>{const lb=d.bld?d.bld.lb:'GF';if(/RF|B\d/.test(lb))return;elv(d,lb==='GF')});
    F.sort((a,b)=>((b.bld||{}).lb==='GF')-((a.bld||{}).lb==='GF'));
    return F;
  }
  function box(P){const X=P.filter((v,i)=>!(i%2)),Y=P.filter((v,i)=>i%2);return [Math.min(...X),Math.min(...Y),Math.max(...X),Math.max(...Y)]}
  function elv(d,gf){
    const I=dwRoomInfo(d),n={},tg=k=>{n[k]=(n[k]||0)+1;return String(n[k]).padStart(2,'0')},lv=d.bld?d.bld.lb:'GF';
    const PRE={cam_dome:'CAM',cam_bullet:'CAM',cam_ptz:'CAM',fa_smoke:'SD',fa_mcp:'MCP',fa_snd:'SND',fa_panel:'FACP',net_ap:'AP',net_dp:'DP',pa_ceil:'SP',acs_door:'DR',lt_pan:'LT',lt_exit:'EX',nvr:'NVR',mon:'MON',pa_amp:'AMP',dc_rack:'RK',acs_ctrl:'AC',el:'',fa_heat:'HD',pw_db:'DB',ids_pir:'PIR',ids_panel:'IDP',env_th:'TH'};
    let c=0;const add=(k,x,y,a,p)=>{const pr=PRE[k]||'D',t=pr+'-'+lv+'-'+tg(pr),q=it('x'+(++c),k,+x.toFixed(2),+y.toFixed(2),a||0,prop(k,p));q.tag=t;q.id=d.id+'_x'+c;d.items.push(q);return q};
    const rk=[];let srv=null,sec=null,ele=null,cor=null;
    for(const r of d.rooms){const i=I.get(r.id);if(!i||!i.poly)continue;const [x0,y0,x1,y1]=box(i.poly),w=x1-x0,h=y1-y0,nm=r.nm||'';
      if(/server/i.test(nm))srv={r,x0,y0,x1,y1};if(/security/i.test(nm))sec={r,x0,y0,x1,y1};if(/electrical/i.test(nm))ele={r,x0,y0,x1,y1};if(/^corridor/i.test(nm))cor={r,x0,y0,x1,y1};
      if(/stair 1|stair 2|lift \d|duct|shaft|ramp|riser|balcony|terrace/i.test(nm))continue;
      r.cl='tile';r.h=3;
      if(/^corridor/i.test(nm)){const yc=(y0+y1)/2;for(let x=x0+3;x<x1-1;x+=7.5){add('fa_smoke',x,yc);add('pa_ceil',x+1.8,yc);}for(let x=x0+6;x<x1-2;x+=12)add('net_ap',x-.8,yc);for(let x=x0+2;x<x1;x+=3.6)add('lt_pan',x,yc);continue}
      const wc=/WC|toilet/i.test(nm),nx=Math.max(1,Math.round(w/6)),ny=Math.max(1,Math.round(h/7));
      for(let a=0;a<nx;a++)for(let b=0;b<ny;b++)add(/pantry|kitchen|electrical/i.test(nm)?'fa_heat':'fa_smoke',x0+w*(a+.5)/nx,y0+h*(b+.5)/ny);
      const lx=Math.max(1,Math.round(w/2.6)),ly=Math.max(1,Math.round(h/2.7));for(let a=0;a<lx;a++)for(let b=0;b<ly;b++){const x=x0+w*(a+.5)/lx,y=y0+h*(b+.5)/ly;if(!d.items.some(q=>Math.hypot(q.x-x,q.y-y)<.5))add('lt_pan',x,y)}
      if(wc)continue;
      if(!/server|electrical/i.test(nm)){add('pa_ceil',x0+w/2+.9,y0+h/2+.9);if(w*h>24)add('net_ap',x0+w/2-.9,y0+h/2-.9)}
      if(/office|meeting|open|reception|security/i.test(nm))for(let y=y0+1.5;y<y1-1;y+=2.4){add('net_dp',x0+.12,y,0,{h:.3});if(w>3.4)add('net_dp',x1-.12,y+.5,180,{h:.3})}
    }
    const yc=cor?(cor.y0+cor.y1)/2:9;
    if(srv){const {x0,y0,x1,y1,r}=srv;for(let i=0;i<3;i++){const q=add('dc_rack',x0+1.6+i*.8,y0+4.2,270,{u:42,w:800,d:1000,rt:'floor',eq:GD.eq(i)});rk.push(q)}add('cam_dome',x0+.3,y1-.3,-45,{h:2.8});add('env_th',x0+1.6,y0+3.4,0);add('pw_db',x0+.12,y0+2,0,{});add('acs_ctrl',x1-.12,y0+1.6,180,{})}
    if(sec){const {x0,y0,x1,y1}=sec;add('nvr',x0+.6,y1-1,0);add('mon',x0+.15,y0+3.6,0,{h:1.5});add('fa_panel',x1-.12,y0+2.2,180,{h:1.5});add('pa_amp',x0+.6,y1-2,0);add('ids_panel',x1-.12,y0+3.4,180,{h:1.5})}
    if(ele){add('pw_db',ele.x0+.12,ele.y0+3,0,{});add('pw_db',ele.x0+.12,ele.y0+4.4,0,{})}
    if(cor){add('cam_dome',cor.x0+.4,yc,0,{h:2.8});add('cam_dome',cor.x1-.4,yc,180,{h:2.8});add('fa_mcp',cor.x0+1,cor.y0+.1,90,{h:1.2});add('fa_mcp',cor.x1-1.2,cor.y0+.1,90,{h:1.2});add('fa_snd',cor.x0+1.6,cor.y0+.1,90,{h:2.4});add('fa_snd',cor.x1-1.8,cor.y0+.1,90,{h:2.4});add('lt_exit',cor.x0+.8,yc+.5,0);add('lt_exit',cor.x1-.8,yc+.5,0)}
    for(const r of d.rooms){const i=I.get(r.id);if(!i||!i.poly)continue;const [x0,y0,x1,y1]=box(i.poly);if(/lobby/i.test(r.nm)&&!/stair/i.test(r.nm)){add('cam_dome',x0+.35,y0+.35,45,{h:2.8});if(x1-x0>5)add('cam_dome',x1-.35,y0+.35,135,{h:2.8})}}
    if(gf){const W=d.walls.filter(w=>w.ty==='ext'),X=W.flatMap(w=>[w.a[0],w.b[0]]),Y=W.flatMap(w=>[w.a[1],w.b[1]]),a=Math.min(...X),b=Math.min(...Y),e=Math.max(...X),f=Math.max(...Y);add('cam_bullet',0,b-.1,225,{h:3.6});add('cam_bullet',e+.1,b-.1,315,{h:3.6});add('cam_bullet',e+.1,f+.1,45,{h:3.6});add('cam_bullet',0,f+.1,135,{h:3.6})}
    // doors with access control
    const WM=new Map(d.walls.map(w=>[w.id,w]));for(const o2 of d.opens){if(o2.k==='win')continue;const w0=WM.get(o2.w);if(!w0)continue;const L0=Math.hypot(w0.b[0]-w0.a[0],w0.b[1]-w0.a[1])||1,q={x:w0.a[0]+(w0.b[0]-w0.a[0])*o2.at/L0,y:w0.a[1]+(w0.b[1]-w0.a[1])*o2.at/L0};const near=d.rooms.find(r=>/server|electrical|security|riser/i.test(r.nm)&&I.get(r.id)&&near2(I.get(r.id).poly,q));if(near&&!o2.acs){const t=add('acs_door',q.x,q.y,0,{host:o2.id,dname:near.nm});o2.acs=t.id}}
    // cables: along the corridor to the racks or to the panel
    if(rk[0]&&cor){const T=rk[0],fp=d.items.find(q=>q.k==='fa_panel'),cx=(srv.x1-1),inY=srv.y0-.05;let m=0;const cab=(t,a,b,P)=>d.cables.push({id:d.id+'_c'+(++m),t,from:a.id,to:b.id,tag:(t==='cat6a'?'D':t==='fph30'?'F':'N')+'-'+lv+'-'+String(m).padStart(3,'0'),pts:P.flat(),z:3.35});
      for(const q of d.items){if(/^cam_|^net_ap|^acs_door/.test(q.k))cab('cat6',q,T,[[q.x,q.y],[q.x,yc+.35],[cx,yc+.35],[cx,T.y+.9],[T.x,T.y+.9],[T.x,T.y]].filter((p,i,A)=>!i||Math.hypot(p[0]-A[i-1][0],p[1]-A[i-1][1])>.02))}
      if(fp){const S=d.items.filter(q=>/^fa_(smoke|heat|mcp|snd)/.test(q.k)).sort((a,b)=>a.x-b.x);let p=fp;S.forEach(q=>{cab('fph30',p,q,[[p.x,p.y],[p.x,yc-.45],[q.x,yc-.45],[q.x,q.y]].filter((v,i,A)=>!i||Math.hypot(v[0]-A[i-1][0],v[1]-A[i-1][1])>.02));p=q})}
      d.trays.push({id:d.id+'_t1',t:'tray',w:300,h:60,svc:'data',tag:'CT-'+lv+'-01',pts:[cx,yc+.35,cor.x1-.6,yc+.35]},{id:d.id+'_t2',t:'ladder',w:400,h:60,svc:'data',tag:'CL-'+lv+'-01',pts:[cx,yc+.35,cx,T.y+.9,T.x-.4,T.y+.9]});
    }
    if(rk.length)rk.forEach(r=>GD.cords(d,r));d.covShow=true;return d;
  }
  const near2=(P,q)=>{const [x0,y0,x1,y1]=box(P),x=q.x!=null?q.x:q.c&&q.c[0],y=q.y!=null?q.y:q.c&&q.c[1];return x>x0-.4&&x<x1+.4&&y>y0-.4&&y<y1+.4};
  // ── Data centres and power rooms ──
  function suite(nd,np,f,o){const sp=spNew(nd,np);if(f)f(sp);const R=dwTplFloors(Object.assign({ty:'suite',sp},o||{})),D=_dwTpDocs(R,{nm:'North Campus',no:'NC-E',paper:'A1',project:'North Campus'});D.forEach(x=>{_dwDefaults(x);delete x._ok;x.client='Sample Client';x.rev='A'});return D}
  return {office,suite,elv,box,prop};
})();
// A modular data centre, racks with different doors, and a room with one of each panel
GD.room=(id,t,w,h,o)=>__mk(Object.assign({id,title:t,project:'North Campus',walls:[wl('w1',[0,0],[w,0]),wl('w2',[w,0],[w,h]),wl('w3',[w,h],[0,h]),wl('w4',[0,h],[0,0])].map(q=>(q.h=3.4,q)),rooms:[{id:'r1',x:.6,y:.6,nm:t,no:'1'}]},o||{}));
GD.module=()=>{const d=GD.room('mm','Modular data centre',9,6.5,{});d.walls.forEach(w=>{w.a=[w.a[0]-4.5,w.a[1]-3.25];w.b=[w.b[0]-4.5,w.b[1]-3.25]});d.rooms[0].x=-4;d.rooms[0].y=-3;d.items=[it('m1','dc_mod',0,0,0,{mo:'hw2000d',nr:8,kva:120,nb:1,op:1})];return d};
GD.racks=()=>{const d=GD.room('rd','Rack hall',10,8,{});d.walls.forEach(w=>{w.a=[w.a[0]-5,w.a[1]-4];w.b=[w.b[0]-5,w.b[1]-4]});d.rooms[0].x=0;d.rooms[0].y=-3.4;d.items=[['mesh','mesh'],['glass','solid'],['mesh','mesh',1,1],['solid','cool'],['glass','glass',1,1],['none','none'],['solid','mesh',1,1]].map((q,i)=>it('k'+i,'dc_rack',(i-3)*.95,0,270,Object.assign({u:42,w:600,d:1000,eq:spFillEq(42),drf:q[0],drr:q[1]},q[2]?{drfs:1}:null,q[3]?{drrs:1}:null)));return d};
GD.lab=()=>{const K=['acs_ctrl','fa_panel','sup_pnl','nvr','dc_ups','dc_sts','dc_pdu','dc_epo','dc_crac','net_sw','ids_panel','pa_amp','lk_panel','env_mon','bms_ws','pw_gen','pw_ats','pw_mdb','lt_lcp','pv_hyb','pv_inv','ftth_olt','ftth_ont','tv_head','nc_desk','dt_tmr','dt_con','fa_asd','acs_barrier','cam_ptz','lp_cnt','er_pit','site_fountain','site_pool','pw_db'].filter(k=>DW_KINDS[k]),d=GD.room('lab','Test hall',30,16,{});d.items=K.map((k,i)=>{const q=it('l_'+k,k,1.6+(i%12)*2.4,2+Math.floor(i/12)*4.6,0,dwDefaultProps(k)||{});q.tag=DW_KINDS[k].lb.replace(/\s*\(.*/,'').slice(0,22);return q});return d};

// What stands in the three racks of the server room: typical units of the app's own catalogue, and their patch cords
GD.eq=i=>{const C=new Map(DW_RK_CAT.map(c=>[c.id,c.q])),L=[[['fp24',42],['pp24',41],['cm1',40],['sw48p',39],['pp24',38],['cm1',37],['sw24p',36],['pp24',35],['cm1',34],['rt1',32],['nvr32',28],['srv2',24],['srv2',22],['st12',19],['ups6',2]],[['pp24a',42],['cm1',41],['sw10g',40],['srv1',36],['srv1',35],['srv1',34],['srv2',30],['srv2',28],['srv2',26],['st12',22],['st12',20],['ups6',2]],[['pp48',41],['cm1',40],['sw48p',39],['srv2',33],['srv2',31],['nvr64',26],['ups3',2]]][i]||[];const cm=[...DW_RK_CAT].find(c=>c.q.t==='cm');const cnt={};return L.map(([k,u],n)=>{const q=Object.assign({},k==='cm1'?(cm&&cm.q)||{t:'cm',h:1}:C.get(k)||{t:'other',h:1});const p={patch:'PP',odf:'FP',switch:'SW',router:'RT',server:'SRV',nvr:'NVR',storage:'ST',ups:'UPS',cm:'CM'}[q.t]||'EQ';cnt[p]=(cnt[p]||0)+1;return Object.assign(q,{id:'e'+i+'_'+n,u,n:p==='CM'?'':p+String(cnt[p]).padStart(2,'0'),pf:'AB'})})};
GD.cords=(d,rk)=>{const E=rk.p.eq,P=E.filter(e=>e.t==='patch'),S=E.filter(e=>e.t==='switch');d.pcd=d.pcd||{};d.plinks=d.plinks||[];P.forEach((p,i)=>{const s=S[Math.min(i,S.length-1)];if(!s)return;for(let n=1;n<=Math.min(16,p.ports||24);n++)d.plinks.push({id:'pl'+rk.id+i+'_'+n,a:'E:'+rk.id+':'+p.id+':'+n,b:'E:'+rk.id+':'+s.id+':'+(i===1&&S.length===1?n+20:n)})})};
GD.marks=d=>{const now=Date.now(),L=[],st=['cabled','installed','commissioned'];d.items.filter(i=>/^(cam_|fa_|net_ap|acs_|pa_)/.test(i.k)).forEach((q,i)=>{const n=i%5===4?1:i%3+1,h=[];for(let k=0;k<n;k++)h.push({st:st[k],at:new Date(now-(20-k*5-(i%5))*864e5).toISOString(),by:'Field Technician'});L.push({id:d.id+'_'+q.id,did:d.id,iid:q.id,st:st[n-1],hist:h,by:'Field Technician',at:h[n-1].at,updatedAt:h[n-1].at})});return L};
