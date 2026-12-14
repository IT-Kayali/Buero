/* KI-Büro: echte Menschenmodelle (Quaternius Universal Base Characters + Universal Animation Library, CC0).
   Lädt die Modelle aus /menschen/, kleidet sie per Shader ein (Oberteil, Hose, Schuhe, Hautton) und animiert sie.
   Fällt still auf die gezeichneten Figuren zurück, wenn etwas fehlt. Braucht THREE, THREE.GLTFLoader, THREE.SkeletonUtils. */
(function () {
  const BASE = (window.MENSCHEN_PFAD || 'menschen/');
  const HAARE = { kurz: 'hair_simpleparted', seitenscheitel: 'hair_simpleparted', lang: 'hair_long', bob: 'hair_long', zopf: 'hair_long', dutt: 'hair_buns', locken: 'hair_buzzed', glatze: null };
  const HAARE_W = { kurz: 'hair_buzzedfemale', locken: 'hair_buzzedfemale' };
  const CLIPS = { idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', walk: 'Walk_Loop', jog: 'Jog_Fwd_Loop', sit: 'Sitting_Idle_Loop', sittalk: 'Sitting_Talking_Loop', dance: 'Dance_Loop', interact: 'Interact', push: 'Push_Loop', kneel: 'Fixing_Kneeling', pickup: 'PickUp_Table', sleep: 'Sitting_Idle_Loop' };
  const REGION = n => /^(Head|neck_01)$/.test(n) || /^(hand|index|middle|pinky|ring|thumb)_/.test(n) ? 0
    : /^lowerarm_/.test(n) ? 4 : /^(spine_0\d|clavicle_|upperarm_)/.test(n) ? 1 : /^(pelvis|thigh_|calf_)/.test(n) ? 2 : /^(foot_|ball_)/.test(n) ? 3 : 0;
  let A = null, loading = null;
  const C = c => new THREE.Color(c);

  const SRC = n => (window.MENSCHEN_DATEN && window.MENSCHEN_DATEN[n]) || BASE + n; // Vorschau: Dateien eingebettet
  function loadGLB(url) { return new Promise((ok, no) => new THREE.GLTFLoader().load(url, ok, undefined, no)); }
  function loadTex(url) { return new Promise((ok, no) => new THREE.TextureLoader().load(url, t => { t.flipY = false; ok(t); }, undefined, no)); }

  // Kleidungsbereiche aus den Knochengewichten berechnen (einmal pro Körper)
  function addRegions(mesh) {
    const g = mesh.geometry; if (g.getAttribute('region')) return;
    const si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight'), bones = mesh.skeleton.bones, n = si.count, r = new Float32Array(n * 4), gw = ['getX', 'getY', 'getZ', 'getW'];
    // Gewichte je Bereich aufsummieren: x = Oberteil, y = Hose, z = Schuhe, w = Unterarm. Haut ist der Rest.
    for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) {
      const ww = sw[gw[k]](i), rg = REGION(bones[si[gw[k]](i)] ? bones[si[gw[k]](i)].name : '');
      if (rg === 1) r[i * 4] += ww; else if (rg === 2) r[i * 4 + 1] += ww; else if (rg === 3) r[i * 4 + 2] += ww; else if (rg === 4) r[i * 4 + 3] += ww;
    }
    g.setAttribute('region', new THREE.BufferAttribute(r, 4));
  }
  function bodyMaterial(tex, look) {
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.82, metalness: 0 });
    const U = { uSkin: { value: C(look.haut || '#e0ac82') }, uTop: { value: C(look.oben || '#3b5b7a') }, uBot: { value: C(look.unten || '#24303f') }, uShoe: { value: C(look.schuhe || '#1c1c1c') }, uSleeve: { value: look.aermel === 'kurz' ? 0 : 1 } };
    m.userData.U = U;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = 'attribute vec4 region;\nvarying vec4 vRegion;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvRegion = region;');
      sh.fragmentShader = 'uniform vec3 uSkin; uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uShoe; uniform float uSleeve;\nvarying vec4 vRegion;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        float lum = clamp(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)) / 0.507, 0.55, 1.35);
        float sl = vRegion.w * uSleeve, sk = 1.0 - vRegion.x - vRegion.y - vRegion.z - vRegion.w + vRegion.w * (1.0 - uSleeve);
        float sh = 0.94 + 0.08 * clamp(lum - 0.6, 0.0, 1.0);
        vec3 col = uSkin * lum; float best = sk;
        if (vRegion.x + sl > best) { best = vRegion.x + sl; col = uTop * sh; }
        if (vRegion.y > best) { best = vRegion.y; col = uBot * sh; }
        if (vRegion.z > best) { best = vRegion.z; col = uShoe; }
        diffuseColor.rgb = col;`);
    };
    m.customProgramCacheKey = () => 'kib-koerper';
    return m;
  }

  function load() {
    if (loading) return loading;
    if (!window.THREE || !THREE.GLTFLoader || !THREE.SkeletonUtils) return (loading = Promise.reject(new Error('Lader fehlt')));
    const hairs = ['hair_simpleparted', 'hair_long', 'hair_buns', 'hair_buzzed', 'hair_buzzedfemale', 'hair_beard'];
    loading = Promise.all([loadGLB(SRC('mann.glb')), loadGLB(SRC('frau.glb')), loadGLB(SRC('bewegungen.glb')), loadTex(SRC('haut_m_hell.jpg')), loadTex(SRC('haut_w_hell.jpg')), loadTex(SRC('auge.jpg')), loadTex(SRC('haar1.png')), loadTex(SRC('haar2.png')), ...hairs.map(h => loadGLB(SRC(h + '.glb')))])
      .then(([m, w, an, tm, tw, eye, h1, h2, ...hs]) => {
        const H = {}; hairs.forEach((h, i) => { H[h] = hs[i]; });
        A = { m, w, clips: Object.fromEntries(an.animations.map(c => [c.name, c])), tex: { m: tm, w: tw, eye, h1, h2 }, H };
        // Körper vorbereiten: Kleidungsbereiche berechnen
        for (const g of [m, w]) g.scene.traverse(o => { if (o.isSkinnedMesh && o.geometry.attributes.position.count > 3000) addRegions(o); });
        // Größe messen (Ruhepose) für die Skalierung auf echte Körpergröße
        for (const g of [m, w]) { const b = new THREE.Box3().setFromObject(g.scene); g.userData.h = b.max.y - b.min.y; }
        return A;
      });
    return loading;
  }

  function make(person, opts = {}) {
    if (!A) return null;
    const P = person || {}, L = P.look || {}, w = P.geschlecht === 'w', src = w ? A.w : A.m;
    const root = THREE.SkeletonUtils.clone(src.scene), holder = new THREE.Group();
    holder.add(root);
    const hairCol = C(L.haar || '#3b2a20');
    let skel = null, body = null;
    root.traverse(o => {
      if (!o.isSkinnedMesh) return;
      o.frustumCulled = false; o.castShadow = !!opts.shadows; o.receiveShadow = false;
      if (o.geometry.getAttribute('region')) { body = o; skel = o.skeleton; o.material = bodyMaterial(w ? A.tex.w : A.tex.m, opts.isChief ? { ...L, oben: '#232a33', unten: '#232a33', aermel: 'lang' } : L); }
      else if (/eye/i.test(o.material.name || '') || /Face\.001|Eyes/.test(o.name)) o.material = new THREE.MeshStandardMaterial({ map: A.tex.eye, roughness: 0.3 });
      else o.material = new THREE.MeshStandardMaterial({ map: w ? A.tex.h2 : A.tex.h1, color: hairCol.clone().multiplyScalar(1.4), roughness: 0.7 });
    });
    // Frisur, Bart und Augenbrauen an das Skelett des Körpers hängen
    const bonesByName = {}; if (skel) for (const b of skel.bones) bonesByName[b.name] = b;
    const addPart = (key, color) => {
      const g = A.H[key]; if (!g || !skel) return;
      const part = THREE.SkeletonUtils.clone(g.scene);
      part.traverse(o => {
        if (!o.isSkinnedMesh) return;
        const bones = o.skeleton.bones.map(b => bonesByName[b.name] || b);
        o.bind(new THREE.Skeleton(bones, o.skeleton.boneInverses), o.bindMatrix);
        o.material = new THREE.MeshStandardMaterial({ map: key.startsWith('hair_l') || key.startsWith('hair_b') && key !== 'hair_beard' ? A.tex.h2 : A.tex.h1, color: color.clone().multiplyScalar(1.4), roughness: 0.72, side: THREE.DoubleSide });
        o.frustumCulled = false; o.castShadow = !!opts.shadows;
        body.parent.add(o);
      });
    };
    const fr = L.frisur || 'kurz', hk = (w && HAARE_W[fr]) || HAARE[fr];
    if (hk) addPart(hk, hairCol);
    if (L.bart) addPart('hair_beard', hairCol);
    // Größe: Körpergröße der Person (Männer ca. 1,80 m, Frauen ca. 1,68 m)
    const target = (w ? 1.68 : 1.8) * (L.groesse || 1), s = target / (src.userData.h || 1.8);
    root.scale.multiplyScalar(s);
    const mixer = new THREE.AnimationMixer(root), actions = {};
    const act = k => { const n = CLIPS[k]; if (!actions[n] && A.clips[n]) actions[n] = mixer.clipAction(A.clips[n]); return actions[n]; };
    let cur = null, curKey = '';
    const head = bonesByName.Head, spine = bonesByName.spine_03;
    const api = {
      root: holder, mixer, body, hand: bonesByName.hand_r || null,
      play(key) {
        if (key === curKey) return; const a = act(key) || act('idle'); if (!a) return;
        curKey = key; a.reset(); a.enabled = true; a.setEffectiveWeight(1); a.time = Math.random() * a.getClip().duration;
        if (cur && cur !== a) a.crossFadeFrom(cur, 0.3, false); a.play(); cur = a;
      },
      update(dt, extra) {
        mixer.update(dt);
        if (extra && extra.sleep && head) head.rotateX(0.45);
        if (extra && extra.look && head) head.rotateY(extra.look);
      },
      setLook(l) { const U = body && body.material.userData.U; if (!U) return; if (l.oben) U.uTop.value.set(l.oben); }
    };
    return api;
  }

  window.MENSCH = { load, make, get ready() { return !!A; } };
})();
