// Girêk — ELV Drawings (v371) · surfaces: relief and soft shapes
// ═══════════════════════════════════════════════════════════════════════════
//  1 PBR materials: up to v370 a wall of blocks was a flat picture of blocks.
//    Its joints now lie deeper and its face is rougher, so the sun shows them;
//    the same for paving, brick, stone, tiles, fabric, carpet, wood, asphalt.
//    One small picture per finish holds the slope and the roughness together
//    (one look per point), and it is asked only where a hand's breadth is
//    larger than a few points of the screen: a whole floor seen from above
//    costs what it did. A car's paint has a clear coat over its colour.
//  2 Subdivision surface: a coarse cage of a few dozen corners, rounded by
//    Catmull and Clark's rule, with the edges that shall stay sharp marked:
//    cushions, pillows, seats, the person in the camera's picture.
// ═══════════════════════════════════════════════════════════════════════════
// ── 1 · Relief ──────────────────────────────────────────────────────────────
// finish: [depth between white and black in metres, how much rougher the dark parts, ground roughness factor]
const DW_SF_REL = {wood:[0.0016, 0.35, 0.95], fabric:[0.004, 0.1, 1], conc:[0.005, 0.25, 1], screed:[0.005, 0.3, 0.95], granite:[0.0012, 0.5, 0.85], asphalt:[0.011, 0.05, 1], grass:[0.03, 0, 1], pave:[0.017, 0.25, 0.95], carpet:[0.0065, 0, 1], tile60:[0.006, 1.1, 0.6], tile30:[0.005, 1, 0.62], bark:[0.03, 0.05, 1], gravel:[0.03, 0.1, 1], soil:[0.035, 0, 1], brush:[0.0004, 0.6, 1],
  block:[0.022, 0.15, 1], blockp:[0.004, 0.05, 1], brick:[0.02, 0.15, 1], stone:[0.032, 0.1, 0.95], gyp:[0.002, 0, 1], sand:[0.008, 0.1, 1], steel:[0.035, 0, 1], metal:[0.006, 0, 1]};
const _dwSfRc = {};
// The height of a finish from its own grey picture; the ribs of a steel sheet from their section.
function _dwSfHeight(k){
  const own = !!DW_RL_TX[k], cv = own ? _dwRlCanvas(k) : _dwhCanvas(k), N = cv.width, M = cv.height, px = cv.getContext("2d").getImageData(0, 0, N, M).data, H = new Float32Array(N * M), sz = own ? [DW_RL_TX[k], DW_RL_TX[k]] : [DW3H_FIN[k].w, DW3H_FIN[k].h];
  if(k === "steel") for(let y = 0; y < M; y++) for(let x = 0; x < N; x++){ const u = x / N * 0.25; H[y * N + x] = u < 0.085 ? 0 : u < 0.105 ? (u - 0.085) / 0.02 : u < 0.145 ? 1 : u < 0.165 ? 1 - (u - 0.145) / 0.02 : 0; }
  else for(let i = 0; i < N * M; i++) H[i] = (px[4 * i] * 0.3 + px[4 * i + 1] * 0.6 + px[4 * i + 2] * 0.1) / 255;
  return {H, N, M, sz};
}
function dwSfRelief(k){
  if(!DW_SF_REL[k]) return null; if(_dwSfRc[k]) return _dwSfRc[k];
  const {H, N, M, sz} = _dwSfHeight(k), [dp, ro, rf] = DW_SF_REL[k], out = new Uint8Array(N * M * 4), at = (x, y) => H[((y + M) % M) * N + (x + N) % N];
  let mean = 0; for(let i = 0; i < H.length; i++) mean += H[i]; mean /= H.length;
  for(let y = 0; y < M; y++) for(let x = 0; x < N; x++){
    // a soft slope over three points; the picture's rows run downwards, the texture's upwards
    const dx = (at(x + 1, y) * 2 + at(x + 1, y - 1) + at(x + 1, y + 1) - at(x - 1, y) * 2 - at(x - 1, y - 1) - at(x - 1, y + 1)) / 8 * dp / (sz[0] / N), dy = (at(x, y - 1) * 2 + at(x - 1, y - 1) + at(x + 1, y - 1) - at(x, y + 1) * 2 - at(x - 1, y + 1) - at(x + 1, y + 1)) / 8 * dp / (sz[1] / M), l = 1 / Math.hypot(dx, dy, 1), i = 4 * ((M - 1 - y) * N + x);
    out[i] = Math.round(127.5 - dx * l * 127.5); out[i + 1] = Math.round(127.5 - dy * l * 127.5); out[i + 2] = Math.max(8, Math.min(255, Math.round(127.5 * rf * (1 + (mean - at(x, y)) * ro * 2)))); out[i + 3] = 255;
  }
  const T = THREE, t = new T.DataTexture(out, N, M, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.name = "gk-rel-" + k; t.userData = {keep:1, n:N}; t.needsUpdate = true;
  return (_dwSfRc[k] = t);
}
const _dwSfKind = t => { const n = t && t.name || "", k = n.replace(/^gk-/, ""); return DW_SF_REL[k] ? k : ""; };
const _dwSfRelGL = `
	uniform sampler2D dwRel; uniform float dwRelN;
	vec3 dwBend( const in vec3 eye, const in vec3 sn, const in vec3 mn, const in vec2 s0, const in vec2 s1, const in float fd ) {
		vec3 q0 = dFdx( eye.xyz ), q1 = dFdy( eye.xyz ), N = sn, q1p = cross( q1, N ), q0p = cross( N, q0 );
		vec3 Tn = q1p * s0.x + q0p * s1.x, B = q1p * s0.y + q0p * s1.y;
		float det = max( dot( Tn, Tn ), dot( B, B ) ), sc = ( det == 0.0 ) ? 0.0 : fd * inversesqrt( det );
		return normalize( Tn * ( mn.x * sc ) + B * ( mn.y * sc ) + N * mn.z );
	}
`;
DW_FX_ADD.rel = {
  on:m => !!(m.isMeshStandardMaterial && m.map && _dwSfKind(m.map)),
  go(sh, m){
    const k = _dwSfKind(m.map), t = dwSfRelief(k); sh.uniforms.dwRel = {value:t}; sh.uniforms.dwRelN = {value:t.userData.n};
    sh.fragmentShader = sh.fragmentShader.replace("#include <normalmap_pars_fragment>", "#include <normalmap_pars_fragment>\n" + _dwSfRelGL).replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
	{
		vec2 dwA = dFdx( vUv ), dwB = dFdy( vUv ); float dwW = max( dot( dwA, dwA ), dot( dwB, dwB ) ) * dwRelN * dwRelN;      // points of the picture under one point of the screen, squared
		if ( dwW < 30.0 ) {
			vec4 rl = texture2DGradEXT( dwRel, vUv, dwA, dwB ); vec3 mn = vec3( ( rl.xy * 2.0 - 1.0 ) * ( 1.0 - smoothstep( 14.0, 30.0, dwW ) ), 1.0 );
			normal = dwBend( - vViewPosition, normal, mn, dwA, dwB, faceDirection ); roughnessFactor = min( 1.0, roughnessFactor * mix( rl.z * 2.0, 1.0, smoothstep( 14.0, 30.0, dwW ) ) );
		}
	}`);
  }};
// Clear coat: a thin sharp mirror over the paint of a car, stronger towards its edges
DW_FX_ADD.coat = {
  on:m => !!(m.isMeshStandardMaterial && m.userData && /^body[mp]?$/.test(m.userData.cls || "")),
  go(sh){
    sh.fragmentShader = sh.fragmentShader.replace("#include <output_fragment>", `
	#if defined( USE_ENVMAP )
	{
		float nv = saturate( dot( geometry.normal, geometry.viewDir ) ), fr = 0.04 + 0.96 * pow( 1.0 - nv, 5.0 );
		vec3 rr = inverseTransformDirection( reflect( - geometry.viewDir, geometry.normal ), viewMatrix );
		outgoingLight = outgoingLight * ( 1.0 - fr ) + fr * envMapIntensity * 1.35 * bilinearCubeUV( envMap, rr, CUBEUV_MAX_MIP - 0.0 );
	}
	#endif
	#include <output_fragment>`);
  }};

// ── 2 · Subdivision surface ─────────────────────────────────────────────────
// A cage V [[x, y, z]…] with faces F [[a, b, c, d]…] (three corners too), rounded
// lv times by Catmull and Clark's rule. cr: {"a_b": how sharp an edge stays, in
// rounds}; edges at a border stay on it. Gives P (corners), Q (four-cornered
// faces) and for each the cage face it came from and where on it: B, U.
function dwSubd(V, F, cr, lv){
  let P = V.map(p => p.slice()), Q = F.map(f => f.slice()), B = F.map((_, i) => i), U = F.map(f => f.length === 4 ? [0, 0, 1, 0, 1, 1, 0, 1] : [0, 0, 1, 0, 0.5, 1]), S = new Map();
  const ek = (a, b) => a < b ? a + "_" + b : b + "_" + a, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
  if(cr) for(const k in cr){ const [a, b] = k.split("_").map(Number); S.set(ek(a, b), cr[k]); }
  for(let r = 0; r < lv; r++){
    const E = new Map(), n = P.length, C = Q.map(f => { const o = [0, 0, 0]; f.forEach(i => { o[0] += P[i][0]; o[1] += P[i][1]; o[2] += P[i][2]; }); return o.map(x => x / f.length); });
    Q.forEach((f, i) => f.forEach((a, k) => { const b = f[(k + 1) % f.length], q = ek(a, b); let e = E.get(q); if(!e) E.set(q, e = {a, b, f:[], s:S.get(q) || 0}); e.f.push(i); }));
    const at = P.map(() => ({f:[0, 0, 0], nf:0, e:[0, 0, 0], ne:0, c:[], s:0})), N = P.slice(), S2 = new Map();
    Q.forEach((f, i) => f.forEach(a => { const v = at[a]; v.nf++; for(let k = 0; k < 3; k++) v.f[k] += C[i][k]; }));
    E.forEach(e => {
      const m = mid(P[e.a], P[e.b]), hard = e.f.length < 2 ? 1 : Math.min(1, e.s); let p = m; if(hard < 1){ const c = mid(C[e.f[0]], C[e.f[1]]), q = mid(m, c); p = [0, 1, 2].map(k => q[k] + (m[k] - q[k]) * hard); }
      e.p = N.length; N.push(p); [[e.a, e.b], [e.b, e.a]].forEach(([a, b]) => { const v = at[a]; v.ne++; for(let k = 0; k < 3; k++) v.e[k] += m[k]; if(hard > 0){ v.c.push(b); v.s = Math.max(v.s, hard); } });
      if(e.s > 1 && e.f.length > 1){ S2.set(ek(e.a, e.p), e.s - 1); S2.set(ek(e.p, e.b), e.s - 1); } else if(e.s > 1){ S2.set(ek(e.a, e.p), e.s); S2.set(ek(e.p, e.b), e.s); }
    });
    for(let i = 0; i < n; i++){
      const v = at[i], p = P[i]; if(!v.nf) continue; const k = v.nf, sm = [0, 1, 2].map(j => (v.f[j] / k + 2 * v.e[j] / v.ne + (k - 3) * p[j]) / k);
      if(v.c.length < 2) N[i] = sm; else if(v.c.length === 2){ const a = P[v.c[0]], b = P[v.c[1]], q = [0, 1, 2].map(j => (a[j] + 6 * p[j] + b[j]) / 8); N[i] = [0, 1, 2].map(j => sm[j] + (q[j] - sm[j]) * v.s); } else N[i] = v.s >= 1 ? p.slice() : [0, 1, 2].map(j => sm[j] + (p[j] - sm[j]) * v.s);
    }
    const Q2 = [], B2 = [], U2 = [];
    Q.forEach((f, i) => { const c = N.length, m = f.length, u = U[i]; N.push(C[i]); let cu = 0, cv = 0; for(let k = 0; k < m; k++){ cu += u[2 * k] / m; cv += u[2 * k + 1] / m; }
      for(let k = 0; k < m; k++){ const a = f[k], b = f[(k + 1) % m], z = f[(k + m - 1) % m], k1 = (k + 1) % m, k0 = (k + m - 1) % m; Q2.push([a, E.get(ek(a, b)).p, c, E.get(ek(z, a)).p]); B2.push(B[i]); U2.push([u[2 * k], u[2 * k + 1], (u[2 * k] + u[2 * k1]) / 2, (u[2 * k + 1] + u[2 * k1 + 1]) / 2, cu, cv, (u[2 * k] + u[2 * k0]) / 2, (u[2 * k + 1] + u[2 * k0 + 1]) / 2]); } });
    P = N; Q = Q2; B = B2; U = U2; S = S2;
  }
  return {P, Q, B, U, S};
}
// The rounded cage as shapes for the graphics chip, one per part name:
// tag(face, u, v) gives the name; soft normals over all of it, broken only
// where two faces meet at more than `crease` (in radians).
function dwSubdGeo(R, tag, crease){
  const T = THREE, {P, Q, B, U} = R, cc = Math.cos(crease == null ? 0.7 : crease), FN = Q.map(f => { const a = P[f[0]], b = P[f[1]], c = P[f[2]], d = P[f[3]], x = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], y = [d[0] - b[0], d[1] - b[1], d[2] - b[2]], n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]; return n; }), L = FN.map(n => Math.hypot(...n) || 1), at = P.map(() => []), G = {};
  Q.forEach((f, i) => f.forEach(a => at[a].push(i)));
  Q.forEach((f, i) => {
    const u = U[i], k = tag ? tag(B[i], (u[0] + u[2] + u[4] + u[6]) / 4, (u[1] + u[3] + u[5] + u[7]) / 4) : "a"; if(!k) return; const g = G[k] || (G[k] = {p:[], n:[], i:[], m:new Map()});
    const ix = f.map(a => { const n = [0, 0, 0]; let key = a + ":"; at[a].forEach(j => { if((FN[i][0] * FN[j][0] + FN[i][1] * FN[j][1] + FN[i][2] * FN[j][2]) / (L[i] * L[j]) >= cc){ n[0] += FN[j][0]; n[1] += FN[j][1]; n[2] += FN[j][2]; key += j + ","; } }); let q = g.m.get(key); if(q == null){ q = g.p.length / 3; g.m.set(key, q); const l = Math.hypot(...n) || 1; g.p.push(...P[a]); g.n.push(n[0] / l, n[1] / l, n[2] / l); } return q; });
    g.i.push(ix[0], ix[1], ix[2], ix[0], ix[2], ix[3]);
  });
  const o = {}; for(const k in G) o[k] = {p:new Float32Array(G[k].p), n:new Float32Array(G[k].n), i:G[k].p.length > 196605 ? new Uint32Array(G[k].i) : new Uint16Array(G[k].i)}; void T; return o;
}
const _dwSfMem = new Map();
// The kit's part: K.sub(group, x, y, z, key, () => ({V, F, cr}), {part: material}, {tag, lv:[light, full], crease})
const _dwSfKit0 = _dw3MdKit;
_dw3MdKit = function(mat){
  const K = _dwSfKit0(mat); if(!K.rl || K.sub) return K; const gc = new Map();
  K.sub = (g, x, y, z, key, make, mats, o) => {
    o = o || {}; const lv = (o.lv || [1, 2])[_dwRlDet > 1 ? 1 : 0], k = key + "|" + lv; let A = _dwSfMem.get(k); if(!A){ const c = make(); A = dwSubdGeo(dwSubd(c.V, c.F, c.cr, lv), o.tag, o.crease); if(_dwSfMem.size > 60) _dwSfMem.clear(); _dwSfMem.set(k, A); }
    let L = gc.get(k); if(!L){ L = {}; for(const n in A){ const b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.BufferAttribute(A[n].p, 3)); b.setAttribute("normal", new THREE.BufferAttribute(A[n].n, 3)); b.setIndex(new THREE.BufferAttribute(A[n].i, 1)); L[n] = b; } gc.set(k, L); }
    return Object.keys(L).map(n => K.put(g, L[n], mats[n] || mats.a, null, x, y, z));
  };
  return K;
};
// ── Cushions ────────────────────────────────────────────────────────────────
// A filled cushion: full in the middle, thin at its corners, with a seam all round. l along x, w along y, h its
// height in the middle; full: how much of the height is left at the edges
function _dwSfPillow(l, w, h, full){
  const V = [], F = [], cr = {}, n = 4, X = [-1, -0.62, 0.62, 1], e = full, ix = (i, j, t) => t ? n * n + i * n + j : i * n + j;
  for(const t of [0, 1]) for(let i = 0; i < n; i++) for(let j = 0; j < n; j++){ const u = X[i], v = X[j], ei = i === 0 || i === n - 1, ej = j === 0 || j === n - 1, k = ei && ej ? 1.035 : ei || ej ? 0.975 : 1, z = ei && ej ? e * 0.55 : ei || ej ? e : 1.18; V.push([u * l / 2 * k, v * w / 2 * k, h / 2 + (t ? 1 : -1) * z * h / 2]); }
  for(let i = 0; i + 1 < n; i++) for(let j = 0; j + 1 < n; j++){ F.push([ix(i, j, 1), ix(i + 1, j, 1), ix(i + 1, j + 1, 1), ix(i, j + 1, 1)]); F.push([ix(i, j, 0), ix(i, j + 1, 0), ix(i + 1, j + 1, 0), ix(i + 1, j, 0)]); }
  const R = []; for(let i = 0; i < n - 1; i++) R.push([i, 0]); for(let j = 0; j < n - 1; j++) R.push([n - 1, j]); for(let i = n - 1; i > 0; i--) R.push([i, n - 1]); for(let j = n - 1; j > 0; j--) R.push([0, j]);
  R.forEach(([i, j], k) => { const [a, b] = R[(k + 1) % R.length]; F.push([ix(i, j, 0), ix(a, b, 0), ix(a, b, 1), ix(i, j, 1)]); const q = (p, r) => { cr[p < r ? p + "_" + r : r + "_" + p] = 0.55; }; q(ix(i, j, 1), ix(a, b, 1)); q(ix(i, j, 0), ix(a, b, 0)); });
  return {V, F, cr};
}
const _dwSfCushKey = (l, w, h, f) => "pil" + [l, w, h, f].map(v => Math.round(v * 200)).join();
// The kit's cushion (72) with the filled shape wherever something is sat or lain on
const _dwSfSoft = f => function(K, g, w, dp, p, H, open, h){
  if(!K.sub || K.det() < 2) return f(K, g, w, dp, p, H, open, h); const c0 = K.cush;
  K.cush = (q, x, y, z, l, b, t, m, o) => { const s = o && o.soft || 0; if(s < 0.84 || t > 0.45) return c0(q, x, y, z, l, b, t, m, o); if(t > b){ const r = new THREE.Group(); r.position.set(x, y, z + t / 2); r.rotation.x = Math.PI / 2; q.add(r); return K.sub(r, 0, 0, -b / 2, _dwSfCushKey(l, t, b, 0.5), () => _dwSfPillow(l, t, b, 0.5), {a:K.F(m)}, {lv:[1, 2], crease:1}); } return K.sub(q, x, y, z, _dwSfCushKey(l, b, t, s > 0.98 ? 0.28 : 0.62), () => _dwSfPillow(l, b, t, s > 0.98 ? 0.28 : 0.62), {a:K.F(m)}, {lv:[1, 2], crease:1}); };
  try{ return f(K, g, w, dp, p, H, open, h); } finally { K.cush = c0; }
};
["sofa", "bed"].forEach(k => { if(typeof _dwRf[k] === "function") _dwRf[k] = _dwSfSoft(_dwRf[k]); });
// A soft limb: four-cornered rings one after another, [x, y, z, half depth, half width, lean of the ring], closed at both ends
function _dwSfLimb(R){
  const V = [], F = []; R.forEach(([x, y, z, a, b, t]) => { [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([i, j]) => V.push([x + i * a, y + j * b, z + i * a * (t || 0)])); });
  for(let r = 0; r + 1 < R.length; r++) for(let k = 0; k < 4; k++){ const a = 4 * r + k, b = 4 * r + (k + 1) % 4; F.push([a, b, b + 4, a + 4]); }
  F.push([3, 2, 1, 0]); const e = 4 * (R.length - 1); F.push([e, e + 1, e + 2, e + 3]); return {V, F};
}
// The person of the camera's picture, 1.75 m, in work clothes and in the middle of a step
_eyeMan = function(){
  const T = THREE, G = new T.Group(), part = (R, c, n) => { const q = _dwSfLimb(R), A = dwSubdGeo(dwSubd(q.V, q.F, null, 2), null, 3).a, b = new T.BufferGeometry(); b.setAttribute("position", new T.BufferAttribute(A.p, 3)); b.setAttribute("normal", new T.BufferAttribute(A.n, 3)); b.setIndex(new T.BufferAttribute(A.i, 1)); const m = new T.Mesh(b, new T.MeshLambertMaterial({color:new T.Color(c)})); m.material.userData = {rl:{m:n || "fabric"}}; m.castShadow = m.receiveShadow = true; G.add(m); };
  const tr = "#27364D", ve = "#F2B705", sk = "#C9977A", bt = "#2A2522", rf = "#E8EEF2";
  [[1, 0.2, -0.02], [-1, -0.24, 0.1]].forEach(([s, st, li]) => { const kx = st * 0.42 + 0.06; part([[0, s * 0.095, 0.95, 0.105, 0.098], [st * 0.12 + 0.02, s * 0.1, 0.74, 0.1, 0.088], [kx, s * 0.1, 0.5, 0.076, 0.07], [st * 0.72, s * 0.1, 0.3 + li * 0.3, 0.074, 0.066], [st, s * 0.1, 0.1 + li, 0.062, 0.058]], tr); part([[st + 0.02, s * 0.1, 0.13 + li, 0.07, 0.056], [st + 0.03, s * 0.1, 0.075 + li, 0.09, 0.06, li ? -0.5 : 0], [st + 0.05, s * 0.1, 0.03 + li * 0.8, 0.15, 0.06, li ? -0.55 : 0], [st + 0.05, s * 0.1, 0.0 + li * 0.75, 0.15, 0.058, li ? -0.55 : 0]], bt, "leather"); });
  part([[0, 0, 0.88, 0.12, 0.175], [0, 0, 0.98, 0.135, 0.19], [0.005, 0, 1.12, 0.13, 0.18], [0.01, 0, 1.28, 0.145, 0.205], [0, 0, 1.41, 0.13, 0.225], [-0.005, 0, 1.475, 0.085, 0.15], [0, 0, 1.51, 0.06, 0.07]], ve);
  [1.03, 1.2].forEach(z => part([[0.004, 0, z, 0.142, 0.197], [0.004, 0, z + 0.012, 0.15, 0.206], [0.006, 0, z + 0.043, 0.15, 0.206], [0.006, 0, z + 0.055, 0.142, 0.197]], rf));
  [[1, -0.13], [-1, 0.17]].forEach(([s, f]) => { part([[0, s * 0.205, 1.43, 0.058, 0.05], [0, s * 0.235, 1.36, 0.062, 0.056], [f * 0.3, s * 0.255, 1.2, 0.053, 0.05], [f * 0.55, s * 0.262, 1.08, 0.046, 0.044]], ve); part([[f * 0.42, s * 0.26, 1.15, 0.045, 0.042], [f * 0.9 + 0.03, s * 0.26, 0.97, 0.04, 0.037], [f * 1.35 + 0.07, s * 0.25, 0.86, 0.033, 0.03]], tr); part([[f * 1.35 + 0.07, s * 0.25, 0.875, 0.032, 0.026], [f * 1.45 + 0.09, s * 0.248, 0.81, 0.048, 0.022], [f * 1.45 + 0.1, s * 0.246, 0.755, 0.036, 0.02]], sk, "leather"); });
  part([[-0.005, 0, 1.46, 0.055, 0.054], [0.0, 0, 1.54, 0.053, 0.052]], sk, "leather"); part([[0.015, 0, 1.505, 0.072, 0.05], [0.02, 0, 1.55, 0.1, 0.075], [0.008, 0, 1.63, 0.115, 0.09], [0, 0, 1.7, 0.095, 0.08]], sk, "leather"); part([[0.118, 0, 1.585, 0.02, 0.013], [0.117, 0, 1.605, 0.02, 0.011], [0.105, 0, 1.635, 0.014, 0.008]], sk, "leather");
  part([[0.004, 0, 1.635, 0.135, 0.112], [0.002, 0, 1.68, 0.142, 0.12], [0, 0, 1.745, 0.118, 0.1], [0, 0, 1.775, 0.05, 0.042]], "#FFFFFF", "plastic"); part([[0.09, 0, 1.638, 0.105, 0.09], [0.095, 0, 1.65, 0.11, 0.095]], "#FFFFFF", "plastic");
  return G;
};
