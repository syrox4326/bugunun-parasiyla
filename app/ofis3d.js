// Bugünün Parasıyla · 3D ofis sahnesi (Three.js)
// 5 oda: Başkanlık, Yönetim Merkezi, İçerik Üretim, Araştırma ve Strateji, Analiz ve Yönetim.
// Çalışan agent'ın masa lambası yanar, ekranında işi görünür; boştakiler masasında bekler.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const C = { green: 0x0F2A22, green2: 0x163A2F, gold: 0xD4A84B, cream: 0xF4EEE2, darkGold: 0x9C6B1E, receipt: 0xE6D9BF };
const STATUS = {
  calisiyor: { bulb: 0x6EE59E, glow: '#6EE59E', label: 'Çalışıyor' },
  bekliyor: { bulb: 0xE9A949, glow: '#E9A949', label: 'Bekliyor' },
  hata: { bulb: 0xF07A6A, glow: '#F07A6A', label: 'Hata' },
  bosta: { bulb: 0x55605A, glow: null, label: 'Boşta' },
};

// Oda yerleşimi (metre). Üst sıra: Yönetim · Başkanlık · Analiz. Alt sıra: İçerik · Araştırma.
export const ROOMS3D = [
  { id: 'yonetim', n: 'Yönetim Merkezi', x0: -19, x1: -7, z0: -12, z1: -2, floor: 0xEFE7D6, go: 'gorevler' },
  { id: 'baskanlik', n: 'Başkanlık Ofisi', x0: -6, x1: 6, z0: -12, z1: -2, floor: 0xE6D9BF, go: 'ekip', boss: true },
  { id: 'analiz', n: 'Analiz ve Yönetim', x0: 7, x1: 19, z0: -12, z1: -2, floor: 0xEFE7D6, go: 'performans' },
  { id: 'icerik', n: 'İçerik Üretim', x0: -19, x1: -1, z0: 1, z1: 12, floor: 0xF4EEE2, go: 'studyo' },
  { id: 'arastirma', n: 'Araştırma ve Strateji', x0: 1, x1: 19, z0: 1, z1: 12, floor: 0xF4EEE2, go: 'arastirma' },
];
// Veride Selin ve Zeynep "baskanlik" bölümünde; 3D'de Yönetim Merkezi'ne oturuyorlar, başkanlık odası Okan Bey'in.
export const roomOf = a => (a.dept === 'baskanlik' ? (a.id === 'okan' ? 'baskanlik' : 'yonetim') : a.dept);

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function wrap(ctx, text, maxW) {
  const words = String(text || '').split(/\s+/); const lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (ctx.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

function labelSprite(name, sub) {
  const tex = canvasTex(512, 160, (g, w, h) => {
    g.font = '800 54px "Bricolage Grotesque", Manrope, sans-serif';
    const tw = Math.max(g.measureText(name).width, 200) + 60;
    g.fillStyle = 'rgba(15,42,34,.92)'; rr(g, (w - tw) / 2, 6, tw, 84, 22); g.fill();
    g.fillStyle = '#F4EEE2'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, w / 2, 50);
    if (sub) { g.font = '600 34px "IBM Plex Mono", monospace'; g.fillStyle = '#D4A84B'; g.fillText(sub, w / 2, 128); }
  });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  s.scale.set(3.6, 1.125, 1); return s;
}
function roomSign(text) {
  const tex = canvasTex(1024, 128, (g, w, h) => {
    g.fillStyle = '#0F2A22'; rr(g, 0, 0, w, h, 26); g.fill();
    g.fillStyle = '#D4A84B'; g.fillRect(28, 28, 10, 72);
    g.font = '800 64px "Bricolage Grotesque", Manrope, sans-serif'; g.fillStyle = '#F4EEE2'; g.textBaseline = 'middle';
    g.fillText(text, 62, 68);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(8, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  return m;
}
function screenTex(a) {
  const working = a.status === 'calisiyor';
  return canvasTex(512, 300, (g, w, h) => {
    g.fillStyle = working ? '#0F2A22' : '#1C2320'; g.fillRect(0, 0, w, h);
    if (!working) {
      g.fillStyle = '#56645D'; g.font = '600 34px "IBM Plex Mono", monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(a.status === 'hata' ? 'HATA' : a.status === 'bekliyor' ? 'BEKLİYOR' : 'BOŞTA', w / 2, h / 2); return;
    }
    g.fillStyle = '#D4A84B'; g.fillRect(0, 0, w, 54);
    g.fillStyle = '#0F2A22'; g.font = '800 30px "Bricolage Grotesque", Manrope, sans-serif'; g.textBaseline = 'middle';
    g.fillText(a.name || '', 20, 28);
    g.fillStyle = '#F4EEE2'; g.font = '600 30px Manrope, sans-serif';
    wrap(g, a.currentTask || 'Çalışıyor…', w - 40).slice(0, 6).forEach((l, i) => g.fillText(l, 20, 90 + i * 38));
  });
}
const glowTex = canvasTex(128, 128, (g, w) => {
  const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w);
});

export function createOffice(container, { onPickAgent, onPickRoom } = {}) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
  catch (e) { container.innerHTML = '<div class="empty" style="margin:20px">Bu cihaz 3D görünümü desteklemiyor. Soldaki menüden Dashboard\'a geçebilirsiniz.</div>'; return { update() {}, dispose() {} }; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene(); scene.background = new THREE.Color(C.green);
  const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 200);
  camera.position.set(0, 30, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0, 0); controls.enableDamping = true; controls.maxPolarAngle = 1.32; controls.minDistance = 10; controls.maxDistance = 110;
  controls.screenSpacePanning = false;

  scene.add(new THREE.HemisphereLight(0xFFF6E5, 0x0F2A22, 1.6));
  const sun = new THREE.DirectionalLight(0xFFF1D6, 2.2); sun.position.set(-14, 30, 18); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 20, bottom: -20, near: 1, far: 80 });
  scene.add(sun);

  // zemin + koridor
  const base = new THREE.Mesh(new THREE.PlaneGeometry(46, 32), new THREE.MeshStandardMaterial({ color: 0x1A3D31, roughness: .95 }));
  base.rotation.x = -Math.PI / 2; base.receiveShadow = true; scene.add(base);
  const runner = new THREE.Mesh(new THREE.PlaneGeometry(40, 1.4), new THREE.MeshStandardMaterial({ color: C.darkGold, roughness: .9 }));
  runner.rotation.x = -Math.PI / 2; runner.position.set(0, 0.01, -0.5); runner.receiveShadow = true; scene.add(runner);

  const pickables = []; const roomMeshes = {};
  const wallMat = new THREE.MeshStandardMaterial({ color: C.green2, roughness: .7 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0xBFD8CC, transparent: true, opacity: .18, roughness: .1 });
  for (const r of ROOMS3D) {
    const w = r.x1 - r.x0, d = r.z1 - r.z0, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
    const fl = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), new THREE.MeshStandardMaterial({ color: r.floor, roughness: .85 }));
    fl.position.set(cx, 0.06, cz); fl.receiveShadow = true; fl.userData.room = r.id; scene.add(fl); pickables.push(fl); roomMeshes[r.id] = fl;
    if (r.boss) { // halı
      const rug = new THREE.Mesh(new THREE.PlaneGeometry(w - 4, d - 4), new THREE.MeshStandardMaterial({ color: C.green, roughness: 1 }));
      rug.rotation.x = -Math.PI / 2; rug.position.set(cx, 0.125, cz); rug.receiveShadow = true; scene.add(rug);
    }
    const H = 1.3, T = 0.18; const doorSide = r.z1 < 0 ? 'z1' : 'z0'; // koridora bakan duvarda kapı
    const seg = (x, z, sx, sz, glass) => { const m = new THREE.Mesh(new THREE.BoxGeometry(sx, glass ? 2.2 : H, sz), glass ? glassMat : wallMat); m.position.set(x, (glass ? 2.2 : H) / 2, z); m.castShadow = !glass; m.receiveShadow = true; scene.add(m); };
    const far = doorSide === 'z1' ? r.z0 : r.z1;
    seg(cx, far, w, T, false);
    seg(r.x0, cz, T, d, false); seg(r.x1, cz, T, d, false);
    const near = doorSide === 'z1' ? r.z1 : r.z0, gap = 3; const half = (w - gap) / 2;
    seg(r.x0 + half / 2, near, half, T, true); seg(r.x1 - half / 2, near, half, T, true);
    const sign = roomSign(r.n); sign.position.set(cx, 2.6, far + (doorSide === 'z1' ? 0.12 : -0.12));
    if (doorSide === 'z0') sign.rotation.y = Math.PI; scene.add(sign);
    // bitki
    const pot = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(.35, .28, .6, 16), new THREE.MeshStandardMaterial({ color: C.darkGold }));
    const p2 = new THREE.Mesh(new THREE.IcosahedronGeometry(.6, 0), new THREE.MeshStandardMaterial({ color: 0x3E7A55, flatShading: true }));
    p1.position.y = .3; p2.position.y = 1.0; pot.add(p1, p2); p1.castShadow = p2.castShadow = true;
    pot.position.set(r.x1 - 1, 0.12, far + (doorSide === 'z1' ? 1 : -1)); scene.add(pot);
  }

  const desks = new Map(); // id -> {group, screen, bulb, glow, person, label, key}
  const deskMat = new THREE.MeshStandardMaterial({ color: C.cream, roughness: .6 });
  const legMat = new THREE.MeshStandardMaterial({ color: C.green, roughness: .5 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x2B4A3F, roughness: .8 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xE3C29B, roughness: .7 });

  function makeDesk(a) {
    const g = new THREE.Group(); g.userData.agentId = a.id;
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, .1, 1.2), deskMat); top.position.y = .78; top.castShadow = top.receiveShadow = true;
    const base1 = new THREE.Mesh(new THREE.BoxGeometry(.1, .74, 1.1), legMat); base1.position.set(-1.1, .38, 0);
    const base2 = base1.clone(); base2.position.x = 1.1; base1.castShadow = base2.castShadow = true;
    const stand = new THREE.Mesh(new THREE.BoxGeometry(.12, .5, .12), legMat); stand.position.set(0, 1.05, -.38);
    const monG = new THREE.Group(); monG.position.set(0, 1.85, -.42); monG.rotation.x = -0.35;
    const mon = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.05, .06), new THREE.MeshStandardMaterial({ color: 0x111614 })); mon.castShadow = true;
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.65, .95), new THREE.MeshBasicMaterial({ map: screenTex(a), toneMapped: false }));
    screen.position.z = .035; monG.add(mon, screen);
    const lampArm = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, .55, 8), legMat); lampArm.position.set(.95, 1.1, -.3);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(.11, 16, 12), new THREE.MeshStandardMaterial({ color: 0x333, emissive: 0x000000, emissiveIntensity: 2 }));
    bulb.position.set(.95, 1.4, -.3);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }));
    glow.position.copy(bulb.position); glow.scale.set(1.6, 1.6, 1);
    const pool = new THREE.Mesh(new THREE.CircleGeometry(.9, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, map: glowTex }));
    pool.rotation.x = -Math.PI / 2; pool.position.set(.6, .835, -.1);
    // sandalye + kişi
    const seat = new THREE.Mesh(new THREE.BoxGeometry(.7, .1, .7), chairMat); seat.position.set(0, .5, .95);
    const back = new THREE.Mesh(new THREE.BoxGeometry(.7, .8, .1), chairMat); back.position.set(0, .95, 1.3);
    const cpole = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, .45, 8), legMat); cpole.position.set(0, .25, .95);
    seat.castShadow = back.castShadow = true;
    const person = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(.28, .55, 6, 14), new THREE.MeshStandardMaterial({ color: C.gold, roughness: .6 }));
    body.position.y = .55; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(.24, 20, 16), skin); head.position.y = 1.18; head.castShadow = true;
    person.add(body, head); person.position.set(0, .55, .95); person.userData.body = body;
    const label = labelSprite(a.name || a.id, (a.model || '').replace(/\s*5\.5/, ''));
    label.position.set(0, 3.45, -.4);
    g.add(top, base1, base2, stand, monG, lampArm, bulb, glow, pool, seat, back, cpole, person, label);
    // tıklama alanı
    const hit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 3.4, 2.8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.set(0, 1.6, .3); hit.userData.agentId = a.id; g.add(hit); pickables.push(hit);
    scene.add(g);
    return { group: g, screen, bulb, glow, pool, person, label, hit, key: '', phase: Math.random() * 6 };
  }

  function layout(agents) {
    const byRoom = {};
    for (const a of agents) (byRoom[roomOf(a)] ||= []).push(a);
    for (const r of ROOMS3D) {
      const list = (byRoom[r.id] || []).sort((x, y) => (x.order || 99) - (y.order || 99));
      const cols = Math.min(list.length, 3) || 1, rows = Math.ceil(list.length / cols);
      const cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2;
      list.forEach((a, i) => {
        const d = desks.get(a.id); if (!d) return;
        const c = i % cols, row = Math.floor(i / cols);
        const inRow = Math.min(cols, list.length - row * cols);
        d.group.position.set(cx + (c - (inRow - 1) / 2) * 5, 0.12, cz + (row - (rows - 1) / 2) * 4.2 - 0.3);
        if (r.boss) d.group.scale.setScalar(1.15);
      });
    }
  }

  function update(S) {
    const agents = S.agents || []; const seen = new Set();
    for (const a of agents) {
      seen.add(a.id);
      let d = desks.get(a.id); if (!d) { d = makeDesk(a); desks.set(a.id, d); }
      const key = [a.status, a.currentTask, a.name].join('|');
      if (key !== d.key) {
        d.key = key;
        d.screen.material.map.dispose(); d.screen.material.map = screenTex(a); d.screen.material.needsUpdate = true;
        const st = STATUS[a.status] || STATUS.bosta;
        d.bulb.material.color.setHex(st.glow ? st.bulb : 0x444b47);
        d.bulb.material.emissive.setHex(st.glow ? st.bulb : 0x000000);
        d.glow.material.color.set(st.glow || '#000'); d.pool.material.color.set(st.glow || '#000');
        d.glow.userData.on = Boolean(st.glow); d.pool.userData.on = Boolean(st.glow);
        d.person.userData.body.material.color.setHex(a.status === 'calisiyor' ? C.gold : 0x9AA59F);
        d.working = a.status === 'calisiyor';
      }
    }
    for (const [id, d] of desks) if (!seen.has(id)) { scene.remove(d.group); pickables.splice(pickables.indexOf(d.hit), 1); desks.delete(id); }
    layout(agents);
  }

  // tıklama (sürüklemeyi tıklama saymaz)
  const ray = new THREE.Raycaster(); const ptr = new THREE.Vector2(); let down = null; let hover = null;
  const el = renderer.domElement;
  const pick = e => {
    const b = el.getBoundingClientRect(); ptr.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
    ray.setFromCamera(ptr, camera); return ray.intersectObjects(pickables, false)[0];
  };
  el.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  el.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return; down = null;
    const h = pick(e); if (!h) return;
    if (h.object.userData.agentId) onPickAgent?.(h.object.userData.agentId);
    else if (h.object.userData.room) onPickRoom?.(ROOMS3D.find(r => r.id === h.object.userData.room));
  });
  el.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return; const h = pick(e); const id = h?.object.userData.agentId || null;
    el.style.cursor = h ? 'pointer' : 'grab';
    if (id !== hover) { if (hover && desks.get(hover)) desks.get(hover).label.scale.set(3.6, 1.125, 1); hover = id; if (id && desks.get(id)) desks.get(id).label.scale.set(4.2, 1.31, 1); }
  });

  // sahnenin tamamı (yaklaşık 42 m genişlik) ekrana sığacak uzaklık
  let fitDist = 36;
  const fitDistance = () => { const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); return Math.min(105, Math.max(34, 21 / (half * camera.aspect) * 0.95, 15 / half)); };
  const ro = new ResizeObserver(() => {
    const w = container.clientWidth, h = container.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / h; camera.updateProjectionMatrix(); fitDist = fitDistance(); const off = (camera.aspect < 1 ? new THREE.Vector3(0, 1, .3) : camera.position.clone().sub(controls.target)).setLength(fitDist); camera.position.copy(controls.target).add(off);
  });
  ro.observe(container);

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clock = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!container.offsetParent) return; // görünmüyorken çizme
    const t = clock.getElapsedTime();
    for (const d of desks.values()) {
      const pulse = reduce ? 1 : .75 + Math.sin(t * 3 + d.phase) * .25;
      d.glow.material.opacity = d.glow.userData.on ? .9 * pulse : 0;
      d.pool.material.opacity = d.pool.userData.on ? .35 * pulse : 0;
      if (!reduce) {
        d.person.position.y = .55 + (d.working ? Math.abs(Math.sin(t * 6 + d.phase)) * .04 : 0);
        d.person.rotation.x = d.working ? -.12 : .12; // çalışan öne eğilir, boştaki arkasına yaslanır
      }
    }
    controls.update(); renderer.render(scene, camera);
  });

  return {
    update,
    focusAgent(id) { const d = desks.get(id); if (!d) return; const p = d.group.position; controls.target.set(p.x, 0, p.z); },
    resetView() { controls.target.set(0, 0, 0); camera.position.set(0, 30, camera.aspect < 1 ? 9 : 30).setLength(fitDist); },
    dispose() { renderer.setAnimationLoop(null); ro.disconnect(); renderer.dispose(); },
  };
}
