// Girêk — ELV Drawings (v371) · light in 3D: glow, beams, tone
// ═══════════════════════════════════════════════════════════════════════════
//  The night view from outside and the lamps inside the walk came with v356
//  (93). What was missing is added to them here:
//  8 Emission: from outside at night the drawing's own lamps are the light.
//    Each has a soft ring round it, and the floors, walls and yards get what
//    the light levels of the plan (124) work out, kept off by the walls. One
//    small picture per floor holds it: forty lamps cost a frame what one does.
//  7 Volumetric light: the beam in the air under a street light, a downlight,
//    a floodlight at night, and the sun's shafts through the windows by day.
//    Off until it is asked for, since see-through shapes cost a phone.
//  10 Tone mapping: how much light becomes how much colour. "Film" is the look
//    since v348; "True colours" keeps the colour of a cable or a door as it is
//    in its list. A brightness on top. Pictures on paper keep the film look.
//  All of it is under Look. Choices stay on the device; a drawing holds none.
// ═══════════════════════════════════════════════════════════════════════════
const DW_LT = {rd:false};
function dwLt(){ if(!DW_LT.rd){ DW_LT.rd = true; let o = {}; try{ o = JSON.parse(localStorage.getItem("dw3_light") || "{}") || {}; }catch(e){} DW_LT.beams = o.b === 1; DW_LT.tone = o.t === "true" ? "true" : "film"; DW_LT.ev = Math.max(-1.5, Math.min(1.5, Number(o.e) || 0)); } return DW_LT; }
function _dwLtKeep(){ try{ localStorage.setItem("dw3_light", JSON.stringify({b:DW_LT.beams ? 1 : 0, t:DW_LT.tone, e:DW_LT.ev})); }catch(e){} }

// ── 10 · Tone ───────────────────────────────────────────────────────────────
// Khronos' PBR Neutral curve: colours under a white light come out as they were chosen
function _dwLtNeutral(){
  const C = THREE.ShaderChunk; if(C._gkNeutral) return; C._gkNeutral = 1;
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace("vec3 CustomToneMapping( vec3 color ) { return color; }", `vec3 CustomToneMapping( vec3 color ) {
	const float s0 = 0.76; const float ds = 0.15; color *= toneMappingExposure;
	float x = min( color.r, min( color.g, color.b ) ), of = x < 0.08 ? x - 6.25 * x * x : 0.04; color -= of;
	float pk = max( color.r, max( color.g, color.b ) ); if ( pk < s0 ) return color;
	float d = 1.0 - s0, np = 1.0 - d * d / ( pk + d - s0 ); color *= np / pk; float g = 1.0 - 1.0 / ( ds * ( pk - np ) + 1.0 );
	return mix( color, vec3( np ), g );
}`);
}
function _dwLtTone(S){ const R = S.R, T = THREE, L = dwLt(), tr = L.tone === "true"; if(tr) _dwLtNeutral(); R.toneMapping = tr ? T.CustomToneMapping : T.ACESFilmicToneMapping; R.toneMappingExposure = (tr ? 0.56 : 0.86) * Math.pow(2, L.ev); }

// ── 8 · The lamps' light on floors and walls ────────────────────────────────
const _dwLtU = {T:{value:null}, B:{value:null}, N:{value:0}, H:{value:0}, Z:{value:new Array(12).fill(-1e6)}, P:{value:new Array(12).fill(1e6)}, G:{value:0}};
const _dwLtGL = `
	uniform sampler2D dwLmT; uniform vec4 dwLmB; uniform float dwLmN; uniform float dwLmH; uniform float dwLmZ[ 12 ]; uniform float dwLmP[ 12 ]; uniform float dwLmG;
	// rgb: light arriving, w: how much of it comes back from the surfaces
	vec4 dwLamp( const in vec3 wp, const in vec3 wn ) {
		float k = 0.0, z = dwLmZ[ 0 ], p = dwLmP[ 0 ];
		for ( int i = 1; i < 12; i ++ ) { if ( float( i ) < dwLmN && wp.z > dwLmZ[ i ] - 0.06 ) { k = float( i ); z = dwLmZ[ i ]; p = dwLmP[ i ]; } }
		vec2 uv = ( wp.xy + wn.xy * 0.34 - dwLmB.xy ) * dwLmB.zw; if ( uv.x <= 0.0 || uv.y <= 0.0 || uv.x >= 1.0 || uv.y >= 1.0 ) return vec4( 0.0 );
		vec4 t = texture2D( dwLmT, vec2( uv.x, ( clamp( uv.y, 0.5 / dwLmH, 1.0 - 0.5 / dwLmH ) + k ) / dwLmN ) ); float h = wp.z - z, sd = 1.0 - abs( wn.z );
		if ( h > p - 0.04 && t.a > 0.0 && wn.z > -0.3 ) return vec4( 0.0 );                       // the top of a wall or a roof: outside
		float m = max( t.r, max( t.g, t.b ) ), f = wn.z > 0.0 ? mix( 1.0, 0.62 * ( 1.0 - 0.45 * smoothstep( p * 0.55, p, h ) ), sd ) : mix( 0.0, 0.62 * ( 1.0 - 0.45 * smoothstep( p * 0.55, p, h ) ), sd );
		return vec4( t.rgb * f + ( m > 0.0 ? t.rgb / m : vec3( 0.0 ) ) * t.a * max( 0.0, - wn.z ), 1.0 ) * ( dwLmG / ( 1.0 + 0.9 * dwLmG * m ) );      // near a lamp the eye closes a little
	}
`;
DW_FX_ADD.lamp = {
  on:m => !!(m.isMeshStandardMaterial && m.userData && m.userData.lg),
  go(sh){
    Object.assign(sh.uniforms, {dwLmT:_dwLtU.T, dwLmB:_dwLtU.B, dwLmN:_dwLtU.N, dwLmH:_dwLtU.H, dwLmZ:_dwLtU.Z, dwLmP:_dwLtU.P, dwLmG:_dwLtU.G});
    sh.fragmentShader = sh.fragmentShader.replace("#include <lights_physical_pars_fragment>", "#include <lights_physical_pars_fragment>\n" + _dwLtGL).replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
	{ vec4 lg = dwLamp( cameraPosition + ( vec4( - vViewPosition, 0.0 ) * viewMatrix ).xyz, inverseTransformDirection( geometry.normal, viewMatrix ) ); irradiance += PI * lg.rgb; radiance = radiance * ( 1.0 + 9.0 * lg.g ); }`);
  }};
// The drawings in view with their place in the scene: [{d, k, ox, oy, z}] (metres); while one walks, the floor one is on
function _dwLtFloors(S){
  if(S.walk){ const d = _dwWkFloor(S), X = _dwWkXf(S, d); return [{d, k:0, ox:X.X(0), oy:X.Y(0), z:S.walk.z || 0}]; }
  if(S.bl){ const F = S.bl.F, z = dwBldLevels(F), o = S.opt, g = F.findIndex(d => (Number(d.bld.i) || 0) >= 0), G0 = g < 0 ? 0 : g, sel = o.fl == null ? -1 : F.findIndex(d => d.id === o.fl), ex = o.ex ? 3.2 : 0; return F.map((d, k) => { const X = dwBldXf(d); return {d, k, ox:X.ox - S.cx, oy:X.oy - S.cy, z:z[k] + (k - G0) * ex}; }).filter(q => sel < 0 ? true : o.only ? q.k === sel : q.k <= sel); }
  const u = dwUpm(S.d) || 1; return [{d:S.d, k:0, ox:-S.cx / u, oy:-S.cy / u, z:0}];
}
function dwLtMap(S){
  const T = THREE, F = _dwLtFloors(S).map(f => Object.assign(f, {M:dwUpm(f.d) ? _dwLtMapOf(f.d) : null})).filter(f => f.M).slice(-12), U = _dwLtU; if(U.T.value) U.T.value.dispose(); U.T.value = null; S.lgN = 0; S.lgF = F;
  if(!F.length){ U.T.value = new T.DataTexture(new Uint8Array(4), 1, 1); U.T.value.needsUpdate = true; U.B.value = new T.Vector4(0, 0, 1, 1); U.N.value = 1; U.H.value = 1; U.G.value = 0; return; }
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, c = Infinity; F.forEach(({M, ox, oy}) => { x0 = Math.min(x0, M.x0 + ox); y0 = Math.min(y0, M.y0 + oy); x1 = Math.max(x1, M.x0 + ox + M.nx * M.c); y1 = Math.max(y1, M.y0 + oy + M.ny * M.c); c = Math.min(c, M.c); });
  const one = F.length === 1, cap = F.length > 4 ? 192 : 256, w = one ? F[0].M.nx : Math.min(cap, Math.ceil((x1 - x0) / c)), h = one ? F[0].M.ny : Math.min(cap, Math.ceil((y1 - y0) / c)), hf = v => T.DataUtils.toHalfFloat(Math.min(60000, v)), D = new Uint16Array(w * h * F.length * 4), med = [];
  F.forEach(({M, ox, oy}, k) => { S.lgN += M.L.length; for(let j = 0; j < h; j++) for(let i = 0; i < w; i++){ const a = Math.floor((x0 + (i + 0.5) * (x1 - x0) / w - ox - M.x0) / M.c), b = Math.floor((y0 + (j + 0.5) * (y1 - y0) / h - oy - M.y0) / M.c); if(a < 0 || b < 0 || a >= M.nx || b >= M.ny) continue; const n = b * M.nx + a, q = 4 * ((k * h + j) * w + i); D[q] = hf(M.C[3 * n]); D[q + 1] = hf(M.C[3 * n + 1]); D[q + 2] = hf(M.C[3 * n + 2]); D[q + 3] = hf(M.Q[n]); if(M.E[n] > 1 && (i + j) % 3 === 0) med.push(M.E[n]); } U.Z.value[k] = F[k].z; U.P.value[k] = F[k].M.top || 1e6; });
  const t = new T.DataTexture(D, w, h * F.length, T.RGBAFormat, T.HalfFloatType); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; U.T.value = t; U.B.value = new T.Vector4(x0, y0, 1 / (x1 - x0), 1 / (y1 - y0)); U.N.value = F.length; U.H.value = h;
  // the eye gets used to the place: a yard at 15 lux is not shown black beside an office at 400
  med.sort((a, b) => a - b); const L = med.length ? med[Math.floor(med.length * 0.72)] : 100; S.lgL = L; U.G.value = 0.0032 * Math.pow(Math.max(0.35, Math.min(14, 220 / L)), 0.72);
}
// two drawings' maps at a time would push each other out of the one that is kept (124)
const _dwLtMem = new Map();
function _dwLtMapOf(d){ const M = dwLgMap(d, {pl:0, max:260}); if(!M) return null; const k = d.id; if(_dwLtMem.size > 20) _dwLtMem.clear(); _dwLtMem.set(k, M); return M; }
// Every lamp in scene metres; of a building cut open, those of the part that stays
function _dwLtLamps(S){ const o = [], P = dvS(S).pl, v = new THREE.Vector3(), F = dsW(S) && S.sm && S.sm.f, W = S.walk, on = F ? F.lt && F.lt.by || new Map() : null; _dwLtFloors(S).forEach(f => dwLgLamps(f.d).forEach(l => { if(on && (W || f.d === F.d) && !((on.get(l.it.id) || {}).lv > 0)) return;      // while one walks: those that are switched on (105)
    const q = {x:l.x + f.ox, y:l.y + f.oy, z:l.h + f.z, z0:f.z, l}; if(!P || P.distanceToPoint(v.set(q.x, q.y, q.z)) > 0) o.push(q); })); return o; }

// ── Rings of light and beams ────────────────────────────────────────────────
const _dwLtTail = "\n	#include <tonemapping_fragment>\n	#include <encodings_fragment>\n";
function _dwLtHalos(S, L){
  const T = THREE, P = [], C = [], K = [], D = [], I = []; L.slice(0, 1500).forEach((q, i) => { const l = q.l, r = Math.min(1.5, 0.16 + 0.011 * Math.sqrt(l.lm)) * (typeof l.b === "number" && l.b < 2 ? 1.1 : 1), dn = l.b === "post" ? 0 : l.b === "aim" ? 0.35 : 1; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([x, y]) => { P.push(q.x, q.y, q.z - 0.04); C.push(l.c[0], l.c[1], l.c[2]); K.push(x * r, y * r); D.push(dn); }); const b = 4 * i; I.push(b, b + 1, b + 2, b, b + 2, b + 3); });
  const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("k", new T.Float32BufferAttribute(K, 2)); g.setAttribute("dn", new T.Float32BufferAttribute(D, 1)); g.setIndex(I);
  const m = new T.ShaderMaterial({transparent:true, depthWrite:false, blending:T.AdditiveBlending, uniforms:{}, vertexColors:true,
    vertexShader:"attribute vec2 k; attribute float dn; varying vec2 vK; varying vec3 vC; void main(){ vec4 p = modelViewMatrix * vec4( position, 1.0 ); vec3 e = normalize( ( vec4( - p.xyz, 0.0 ) * viewMatrix ).xyz ); float s = mix( 1.0, clamp( 0.25 - e.z * 1.1, 0.12, 1.0 ), dn ); vK = k / length( k ) * 1.4142; vC = color * s; p.xy += k; p.z += 0.12; gl_Position = projectionMatrix * p; }",
    fragmentShader:"varying vec2 vK; varying vec3 vC; void main(){ float r = length( vK ); if ( r > 1.0 ) discard; float a = pow( 1.0 - r, 2.6 ) * 0.85 + 0.9 * smoothstep( 0.16, 0.0, r ); gl_FragColor = vec4( vC * a, 1.0 );" + _dwLtTail + "}"});
  return _dwLtPut(S, g, m, "Rings of light", 6);
}
function _dwLtPut(S, g, m, n, ro){ const q = new THREE.Mesh(g, m); m.name = n; m.userData = {noex:1, lin:1}; q.userData = {nb:1, mg:1, lt:1}; q.frustumCulled = false; q.renderOrder = ro; q.castShadow = q.receiveShadow = false; q.raycast = () => {}; S.root.add(q); (S.ltO = S.ltO || []).push(q); return q; }
// Beams: cones of dusty air, soft at their edges, fading as they fall
function _dwLtBeams(S, L){
  const T = THREE, P = [], N = [], C = [], H = [], I = [], sg = 60, v = new T.Vector3();
  L.filter(q => q.l.b !== "post" && !(typeof q.l.b === "number" && q.l.b < 2)).sort((a, b) => b.l.lm - a.l.lm).slice(0, 160).forEach(q => {
    const l = q.l, h = Math.max(0.4, q.z - q.z0), aim = l.b === "aim", an = aim ? 0.62 : l.b === "road" ? 0.78 : 0.42, r0 = l.b === "road" || aim ? 0.13 : 0.05, len = aim ? Math.min(h * 1.9, 14) : h, b = P.length / 3, k = (aim ? 0.045 : l.b === "road" ? 0.14 : 0.15) * Math.min(1, 0.4 + l.lm / 9000), t = aim ? 0.96 : 0, ca = Math.cos(l.a), sa = Math.sin(l.a);
    for(let j = 0; j < 2; j++) for(let i = 0; i <= sg; i++){ const a = i / sg * 6.28319, r = j ? r0 + len * Math.tan(an) : r0, x = Math.cos(a), y = Math.sin(a), put = (px, py, pz) => { const qx = px * Math.cos(t) - pz * Math.sin(t), qz = px * Math.sin(t) + pz * Math.cos(t); return v.set(qx * ca - py * sa, qx * sa + py * ca, qz); }; put(x * r, y * r, -j * len); P.push(q.x + v.x, q.y + v.y, Math.max(q.z0 + 0.01, q.z - 0.05 + v.z)); put(x * Math.cos(an), y * Math.cos(an), Math.sin(an)); N.push(v.x, v.y, v.z); C.push(l.c[0] * k, l.c[1] * k, l.c[2] * k); H.push(j); }
    for(let i = 0; i < sg; i++){ const a = b + i, c = a + sg + 1; I.push(a, c, a + 1, a + 1, c, c + 1); }
  });
  if(!I.length) return null; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new T.Float32BufferAttribute(N, 3)); g.setAttribute("color", new T.Float32BufferAttribute(C, 3)); g.setAttribute("h", new T.Float32BufferAttribute(H, 1)); g.setIndex(I);
  const m = new T.ShaderMaterial({transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.DoubleSide, vertexColors:true, forceSinglePass:true,
    vertexShader:"attribute float h; varying float vH; varying vec3 vN; varying vec3 vP; varying vec3 vC; void main(){ vec4 p = modelViewMatrix * vec4( position, 1.0 ); vP = p.xyz; vN = normalMatrix * normal; vH = h; vC = color; gl_Position = projectionMatrix * p; }",
    fragmentShader:"varying float vH; varying vec3 vN; varying vec3 vP; varying vec3 vC; void main(){ float f = abs( dot( normalize( vN ), normalize( vP ) ) ); float a = f * f * pow( 1.0 - vH, 1.35 ); gl_FragColor = vec4( vC * a, 1.0 );" + _dwLtTail + "}"});
  return _dwLtPut(S, g, m, "Beams of light", 5);
}
// The sun through the windows: thin sheets of lit air along its rays, down to the floor or the first wall. Two sets stand across each other,
// and the eye sees the set it looks through; the other fades, for on edge it would be stripes. Few sheets and not faint ones: a screen
// rounds each to its 256 steps, and thirty faint ones came out violet
function _dwLtShafts(S){
  const T = THREE, sun = S.sun.position.clone().sub(S.sun.target.position).normalize(), P = [], K = [], V = [], I = [], NN = []; if(!(sun.z > 0.12)) return null; let nw = 0; const lh = Math.hypot(sun.x, sun.y) || 1, mx = sun.y / lh, my = -sun.x / lh;
  _dwLtFloors(S).forEach(f => {
    const d = f.d, u = dwUpm(d); if(!u || !(d.walls || []).length) return; const m = dwArchModel(d), R = [...dwRoomInfo(d).values()].filter(q => q.poly && !q.dup), inR = p => R.find(q => _dwaInPoly(p[0], p[1], q.poly));
    m.O.forEach(q => {
      const o = q.o, win = o.k === "win" || o.k === "door" && o.st === "slide"; if(!win || nw >= 60) return; const c = (q.r.L - q.r.R) / 2, w = q.s1 - q.s0; if(!(w > 0)) return; const mid = s => _dwaPt(q.r, (q.s0 + q.s1) / 2, c + s * (q.r.L + q.r.R) * 0.9), sd = [1, -1].find(s => { const n = [q.r.nrm[0] * s, q.r.nrm[1] * s]; return n[0] * sun.x + n[1] * sun.y > 0.12 && !inR(mid(s)) && inR(mid(-s)); }); if(!sd) return; nw++;
      const z0 = o.k === "door" ? 0.05 : Number(o.sill) >= 0 && o.sill !== "" && o.sill != null ? Number(o.sill) : 0.9, z1 = z0 + (Number(o.ht) || 1.2) - 0.05, a = _dwaPt(q.r, q.s0 + w * 0.05, c), b = _dwaPt(q.r, q.s1 - w * 0.05, c), X = p => [p[0] / u + f.ox, p[1] / u + f.oy], A = X(a), B = X(b), nl = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = (A[1] - B[1]) / nl, ny = (B[0] - A[0]) / nl;
      const M = mid(-sd), rm = inR(M); let far = Math.min(9, z1 / sun.z); for(let s = 0.2; s < far; s += 0.2) if(!_dwaInPoly(M[0] - sun.x * s * u, M[1] - sun.y * s * u, rm.poly)){ far = s; break; }
      const quad = (Q, k, vv, nn) => { const i = P.length / 3; Q.forEach(([x, y, z, s], j) => { P.push(x - sun.x * s, y - sun.y * s, z + f.z - sun.z * s); K.push(k[j], f.z + 0.01); V.push(vv[2 * j], vv[2 * j + 1]); NN.push(...nn); }); I.push(i, i + 1, i + 2, i, i + 2, i + 3); }, D = 0.4, fade = t => 1 - 0.6 * t, n = Math.max(5, Math.min(12, Math.round(far * 1.6))), g1 = far / n * Math.abs(nx * sun.x + ny * sun.y);
      for(let i = 0; i < n; i++){ const t = (i + 0.6) / n, s = far * t, k = D * fade(t) * g1; quad([[...A, z0, s], [...B, z0, s], [...B, z1, s], [...A, z1, s]], [k, k, k, k], [0, 0, 1, 0, 1, 1, 0, 1], [nx, ny]); }
      const n2 = Math.max(4, Math.min(9, Math.round(nl * 2.6))), g2 = nl / n2 * Math.abs((B[0] - A[0]) / nl * mx + (B[1] - A[1]) / nl * my); if(g2 > 0.01) for(let i = 0; i < n2; i++){ const t = (i + 0.5) / n2, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, k = D * g2; quad([[x, y, z0, 0], [x, y, z0, far], [x, y, z1, far], [x, y, z1, 0]], [k, k * fade(1), k * fade(1), k], [t, 0, t, 0, t, 1, t, 1], [mx, my]); }
    });
  });
  if(!I.length) return null; const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(P, 3)); g.setAttribute("k", new T.Float32BufferAttribute(K, 2)); g.setAttribute("uv", new T.Float32BufferAttribute(V, 2)); g.setAttribute("nn", new T.Float32BufferAttribute(NN, 2)); g.setIndex(I); const sc = S.sun.color.clone(); if(sc.convertLinearToSRGB) sc.convertLinearToSRGB(); sc.multiplyScalar(1 / Math.max(0.2, sc.r, sc.g, sc.b)).lerp(new T.Color(1, 1, 1), 0.22);
  const m = new T.ShaderMaterial({transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true, uniforms:{c:{value:sc}, sn:{value:sun.clone()}},      // laid one over another like haze, so many of them come near the sun's colour and never beyond; without the tone curve
    vertexShader:"attribute vec2 k; attribute vec2 nn; varying vec2 vK; varying vec2 vV; varying vec3 vW; varying vec2 vQ; void main(){ vK = k; vV = uv; vQ = nn; vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }",
    fragmentShader:"uniform vec3 c; uniform vec3 sn; varying vec2 vK; varying vec2 vV; varying vec3 vW; varying vec2 vQ; void main(){ if ( vW.z < vK.y ) discard; vec3 e = normalize( vW - cameraPosition ); float q = abs( dot( e.xy, vQ ) ), h = max( 0.04, dot( e.xy, e.xy ) - q * q ), al = dot( e, sn ); float a = vK.x / max( 0.1, q ) * q * q / ( q * q + h ) * ( 1.0 - 0.75 * al * al ); vec2 s = smoothstep( vec2( 0.0 ), vec2( 0.16 ), vV ) * smoothstep( vec2( 0.0 ), vec2( 0.16 ), 1.0 - vV ); gl_FragColor = vec4( c, min( 0.5, a * s.x * s.y ) ); }"});
  return _dwLtPut(S, g, m, "Sun shafts", 5);
}

// ── Put on the view ─────────────────────────────────────────────────────────
function _dwLtClear(S){ (S.ltO || []).forEach(o => { if(o.parent) o.parent.remove(o); o.geometry.dispose(); o.material.dispose(); }); S.ltO = []; }
// Called after the light of the time of day is set (93): every build, every change, and when parts were swapped
function dwLtApply(S){
  if(!S || !S.R || !S.root || S.headless) return; const V = dvS(S), L = dwLt(), sim = !!(S.walk && S.sm && S.sm.f), ok = !S.lite && dwRlOk() && V.look === "real", nt = ok && V.tm === "night";
  if(!S.lite && dwRlOk()) _dwLtTone(S);
  const out = nt && !S.walk && !sim, key = !ok ? "" : [out ? 1 : 0, nt ? 1 : 0, L.beams ? 1 : 0, V.tm, S.walk ? "w" + S.walk.k : "", V.sec, V.st, V.sec ? 1 : 0].join(), same = S.ltK === key && (S.ltO || []).every(o => o.parent); S.ltK = key;
  if(!same){ _dwLtClear(S); S.lgN = 0; if(out) dwLtMap(S); const Q = nt ? _dwLtLamps(S) : []; if(out && Q.length) _dwLtHalos(S, Q); if(ok && L.beams){ if(nt) _dwLtBeams(S, Q); else _dwLtShafts(S); } }
  // which materials take the lamps' light, and the faces that give light: brighter at night
  const seen = new Set(), on = out && S.lgN > 0; S.root.traverse(o => { if(!o.material || o.userData.lt) return; [].concat(o.material).forEach(m => {
    if(!m || seen.has(m) || !m.isMeshStandardMaterial) return; seen.add(m); const u = m.userData, lg = on && !(m.transparent && m.opacity < 0.5); if(!!u.lg !== lg){ u.lg = lg ? 1 : 0; m.needsUpdate = true; }
    if(!sim && u.cls !== "glass" && u.em0 && m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0.02 && !/^Ceiling/.test(m.name || "")) m.emissiveIntensity = nt ? Math.max(1.7, u.em0[1] * 1.6) : u.em0[1];
  }); });
}
const _dwLtLight0 = dvLight; dvLight = window.dvLight = function(S){ _dwLtLight0(S); try{ dwLtApply(S); }catch(e){ console.warn("3d light", e); } };
const _dwLtBuild0 = _dw3Build; _dw3Build = function(){ const S = _dw3; if(S && !S.headless) S.ltK = null; return _dwLtBuild0(); };
if(typeof ltPaint === "function"){ const f0 = ltPaint; ltPaint = window.ltPaint = function(S){ const ch = f0(S); if(ch && dwLt().beams && S.walk && dvS(S).tm === "night"){ S.ltK = null; dwLtApply(S); } return ch; }; }      // a lamp switched on or off in the walk
const _dwLtSec0 = window.dvSec; window.dvSec = function(k){ _dwLtSec0(k); const S = _dw3; if(S && (S.ltO || []).length) dwLtApply(S); };
const _dwLtSecAt0 = window.dvSecAt; window.dvSecAt = function(v, done){ _dwLtSecAt0(v, done); const S = _dw3; if(S && done && (S.ltO || []).length){ dwLtApply(S); _dw3Need(); } };
// grass made later than the light was set (123)
if(typeof _dwGmMesh === "function"){ const f0 = _dwGmMesh; _dwGmMesh = function(S, n){ const had = S.gm, m = f0(S, n); if(m && m !== had && S === _dw3 && !S.headless && S.ltK != null && dvS(S).tm !== "noon") dvLight(S); return m; }; }

// ── Under Look ──────────────────────────────────────────────────────────────
const _dwLtMore0 = dvBarMore; dvBarMore = window.dvBarMore = function(S, put, btn, tx){
  _dwLtMore0(S, put, btn, tx); const V = dvS(S), L = dwLt(); if(S.lite || !dwRlOk()) return;
  if(V.look === "real") put("look", btn(L.beams, "dwLtSet('beams')", V.tm === "night" ? "\u2600 Beams under the lamps" : "\u2600 Sun shafts"));
  put("look", tx("Tone")); put("look", btn(L.tone === "film", "dwLtSet('tone','film')", "Film")); put("look", btn(L.tone === "true", "dwLtSet('tone','true')", "True colours")); put("look", tx("Bright"));
  const r = document.createElement("input"); r.type = "range"; r.className = "dw3-cut v3-cut"; r.min = -1.5; r.max = 1.5; r.step = 0.25; r.value = L.ev; r.setAttribute("aria-label", "Brightness of the picture"); r.oninput = () => dwLtSet("ev", r.value); put("look", r);
};
window.dwLtSet = function(k, v){
  const S = _dw3, L = dwLt(); if(!S) return; if(k === "beams") L.beams = !L.beams; else if(k === "tone") L.tone = v === "true" ? "true" : "film"; else if(k === "ev") L.ev = Math.max(-1.5, Math.min(1.5, Number(v) || 0)); _dwLtKeep();
  if(k === "ev") _dwLtTone(S); else { dwLtApply(S); _dw3Bar(); } _dw3Need();
  if(k === "beams" && L.beams && !(S.ltO || []).some(o => /^(Beams|Sun)/.test(o.material.name))) toast(dvS(S).tm === "night" ? "No lamp here throws a beam: panels and posts spread their light all round" : "The sun comes through no window now. Try another time of day");
  if(S.walk) _dwWkGo(S); if(typeof _dvRest === "function") _dvRest(S);
};
Object.assign(window, {dwLt, dwLtApply, dwLtMap});
