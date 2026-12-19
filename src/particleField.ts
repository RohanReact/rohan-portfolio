import * as THREE from "three";

type Field = {
  setIntro: (value: number) => void;
  setMorphTarget: (value: number) => void;
  setStack: (progress: number) => void;
  dispose: () => void;
};

export function createParticleField(
  canvas: HTMLCanvasElement,
  labels: HTMLElement[],
  options: { reduce: boolean; coarse: boolean },
): Field | null {
  const mobile = () => window.innerWidth < 820;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  camera.position.z = 8;

  const N = mobile() ? 3600 : 7200;
  const TAU = Math.PI * 2;
  const arr = () => new Float32Array(N * 3);
  const F = [arr(), arr(), arr(), arr(), arr()];
  const dirA = arr();
  const rA = new Float32Array(N);
  const layA = new Float32Array(N);
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const rnd = Math.random;

  for (let i = 0; i < N; i++) {
    const o = i * 3;
    const layer = i % 3;
    const y = 1 - (i / (N - 1)) * 2;
    const r = Math.sqrt(1 - y * y);
    const th = i * 2.399963;
    const R = 1.9 + (rnd() - 0.5) * 0.08;
    F[0][o] = Math.cos(th) * r * R;
    F[0][o + 1] = y * R;
    F[0][o + 2] = Math.sin(th) * r * R;

    let px = 0;
    let pz = 0;
    const k = rnd();
    if (k < 0.3) {
      const e = rnd() * 4;
      const t2 = rnd();
      px = e < 1 ? -1.85 + t2 * 3.7 : e < 2 ? 1.85 : e < 3 ? -1.85 + t2 * 3.7 : -1.85;
      pz = e < 1 ? -1.25 : e < 2 ? -1.25 + t2 * 2.5 : e < 3 ? 1.25 : -1.25 + t2 * 2.5;
    } else {
      px = (rnd() - 0.5) * 3.7;
      pz = (rnd() - 0.5) * 2.5;
      if (rnd() < 0.4) px = Math.round(px / 0.46) * 0.46;
    }
    F[1][o] = px;
    F[1][o + 1] = (layer - 1) * 1.15 + (rnd() - 0.5) * 0.04;
    F[1][o + 2] = pz;

    const s = rnd();
    const ang = s * 15;
    let hy = (s - 0.5) * 5.8;
    const kind = i % 3;
    const ax = Math.cos(ang) * 1.15;
    const az = Math.sin(ang) * 1.15;
    if (kind === 0) {
      F[2][o] = ax;
      F[2][o + 2] = az;
    } else if (kind === 1) {
      F[2][o] = -ax;
      F[2][o + 2] = -az;
    } else {
      const q = Math.round(s * 38) / 38;
      const a2 = q * 15;
      const x1 = Math.cos(a2) * 1.15;
      const z1 = Math.sin(a2) * 1.15;
      const tt = rnd();
      hy = (q - 0.5) * 5.8;
      F[2][o] = lerp(x1, -x1, tt);
      F[2][o + 2] = lerp(z1, -z1, tt);
    }
    F[2][o + 1] = hy;
    F[2][o] += (rnd() - 0.5) * 0.05;
    F[2][o + 2] += (rnd() - 0.5) * 0.05;

    let gx = (rnd() - 0.5) * 7.4;
    let gz = (rnd() - 0.5) * 6;
    const m3 = rnd();
    if (m3 < 0.45) gx = Math.round(gx / 0.34) * 0.34;
    else if (m3 < 0.9) gz = Math.round(gz / 0.34) * 0.34;
    F[3][o] = gx;
    F[3][o + 1] = -0.2 + (rnd() - 0.5) * 0.03;
    F[3][o + 2] = gz;

    const u = rnd() * TAU;
    const v = rnd() * TAU;
    const RR = 1.9;
    const rr = 0.5;
    F[4][o] = (RR + rr * Math.cos(v)) * Math.cos(u);
    F[4][o + 1] = rr * Math.sin(v);
    F[4][o + 2] = (RR + rr * Math.cos(v)) * Math.sin(u);

    const dx = rnd() * 2 - 1;
    const dy = rnd() * 2 - 1;
    const dz = rnd() * 2 - 1;
    const dl = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    dirA[o] = dx / dl;
    dirA[o + 1] = dy / dl;
    dirA[o + 2] = dz / dl;
    rA[i] = rnd();
    layA[i] = layer;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(F[0], 3));
  geo.setAttribute("aP1", new THREE.BufferAttribute(F[1], 3));
  geo.setAttribute("aP2", new THREE.BufferAttribute(F[2], 3));
  geo.setAttribute("aP3", new THREE.BufferAttribute(F[3], 3));
  geo.setAttribute("aP4", new THREE.BufferAttribute(F[4], 3));
  geo.setAttribute("aDir", new THREE.BufferAttribute(dirA, 3));
  geo.setAttribute("aR", new THREE.BufferAttribute(rA, 1));
  geo.setAttribute("aLayer", new THREE.BufferAttribute(layA, 1));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uMorph: { value: 0 },
      uTime: { value: 0 },
      uIntro: { value: options.reduce ? 1 : 0 },
      uSize: { value: 26 },
      uPR: { value: 1 },
      uHeat: { value: 0.12 },
      uAlpha: { value: 1 },
      uActive: { value: -1 },
      uActW: { value: 0 },
      uMouse: { value: new THREE.Vector2(2, 2) },
      uAspect: { value: 1 },
    },
    vertexShader: `
      attribute vec3 aP1,aP2,aP3,aP4,aDir;
      attribute float aR,aLayer;
      uniform float uMorph,uTime,uIntro,uSize,uPR,uHeat,uAlpha,uActive,uActW,uAspect;
      uniform vec2 uMouse;
      varying vec3 vC;
      varying float vA;
      float w(float k,float u){return max(0.,1.-abs(u-k));}
      void main(){
        float fu=fract(uMorph);
        float base=floor(uMorph);
        float loc=smoothstep(aR*.45,.55+aR*.45,fu);
        float u=uMorph>=4.?4.:base+loc;
        vec3 p=position*w(0.,u)+aP1*w(1.,u)+aP2*w(2.,u)+aP3*w(3.,u)+aP4*w(4.,u);
        float burst=sin(3.14159*loc)*step(.0001,fu)*step(uMorph,3.9999);
        p+=aDir*burst*1.5;
        p.y+=sin(p.x*1.6+uTime*1.1)*cos(p.z*1.3+uTime*.8)*.3*w(3.,u);
        p+=aDir*.035*sin(uTime*.8+aR*20.);
        float e2=clamp(uIntro*1.5-aR*.5,0.,1.);
        float e=1.-pow(1.-e2,3.);
        p=mix(aDir*8.,p,e);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        vec2 nd=gl_Position.xy/gl_Position.w;
        vec2 d=nd-uMouse;
        d.x*=uAspect;
        float f=exp(-dot(d,d)*14.);
        vec2 pv=normalize(d+vec2(1e-5))*f*.11;
        pv.x/=uAspect;
        gl_Position.xy+=pv*gl_Position.w;
        float isAct=step(abs(aLayer-uActive),.5);
        float hi=uActW*isAct;
        float lo=uActW*(1.-isAct);
        gl_PointSize=uSize*uPR*(.7+aR*.9)*(1.+hi*.8)*(1.-lo*.3)/(-mv.z);
        vec3 ember=vec3(1.,.33,.17);
        vec3 ice=vec3(.56,.85,1.);
        float em=smoothstep(uHeat+.06,uHeat-.06,aR);
        vec3 col=mix(ice,ember,em);
        col=mix(col,ember,hi*.85);
        vC=col*(1.+hi*.5);
        vA=uAlpha*(.5+aR*.5)*(1.-lo*.65)*e;
      }
    `,
    fragmentShader: `
      varying vec3 vC;
      varying float vA;
      void main(){
        float d=length(gl_PointCoord-.5);
        float a=pow(1.-clamp(d*2.,0.,1.),1.7);
        gl_FragColor=vec4(vC,a*vA);
      }
    `,
  });

  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  const group = new THREE.Group();
  group.add(pts);
  scene.add(group);

  const D = {
    x: [1.55, 1.6, 1.9, 0, 0],
    y: [0, 0, 0, -0.5, 0],
    s: [1, 1, 0.95, 1.05, 0.95],
    rx: [0.15, 0.95, 0.1, 0.8, 0.35],
    ry: [0, -0.55, 0, 0, 0],
    spin: [1, 0, 0.5, 0, 1],
    heat: [0.12, 0.28, 0.5, 0.18, 0.6],
    alpha: [1, 1, 0.32, 0.75, 0.9],
  };
  const M = { ...D, x: [0, 0, 0, 0, 0], y: [1.55, 1.75, 1.5, 0.4, 1.1], s: [0.72, 0.78, 0.7, 0.72, 0.7], alpha: [1, 1, 0.3, 0.7, 0.9] };

  const cur = { morph: 0, x: 0, y: 0, s: 1, actW: 0, init: false };
  let morphTarget = 0;
  let stackProgress = 0;
  let intro = options.reduce ? 1 : 0;
  let pointerX = 0;
  let pointerY = 0;
  let ndcX = 2;
  let ndcY = 2;
  let lastAct = -1;
  let visible = true;
  let frame = 0;
  const tmp = new THREE.Vector3();
  const started = performance.now();

  const wts = (m: number) => {
    const o: number[] = [];
    for (let k = 0; k < 5; k++) o.push(Math.max(0, 1 - Math.abs(m - k)));
    return o;
  };
  const bl = (a: number[], w: number[]) => {
    let v = 0;
    for (let k = 0; k < 5; k++) v += a[k] * w[k];
    return v;
  };

  const resize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile() ? 1.5 : 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    mat.uniforms.uAspect.value = w / h;
    mat.uniforms.uPR.value = renderer.getPixelRatio();
  };

  const onPointer = (e: PointerEvent) => {
    pointerX = e.clientX / window.innerWidth - 0.5;
    pointerY = e.clientY / window.innerHeight - 0.5;
    ndcX = (e.clientX / window.innerWidth) * 2 - 1;
    ndcY = -(e.clientY / window.innerHeight) * 2 + 1;
  };
  const onVis = () => {
    visible = !document.hidden;
  };

  const tick = () => {
    frame = requestAnimationFrame(tick);
    if (!visible) return;
    const time = (performance.now() - started) / 1000;
    if (!cur.init) {
      cur.morph = morphTarget;
      cur.init = true;
    }
    cur.morph += (morphTarget - cur.morph) * (options.reduce ? 1 : 0.1);
    const w = wts(cur.morph);
    const A = mobile() ? M : D;
    cur.x = lerp(cur.x, bl(A.x, w), 0.12);
    cur.y = lerp(cur.y, bl(A.y, w), 0.12);
    cur.s = lerp(cur.s, bl(A.s, w), 0.12);
    const sp = options.reduce ? 0 : time;
    const spin = bl(A.spin, w);
    const ry = bl(A.ry, w) + sp * 0.12 * spin + Math.sin(sp * 0.25) * 0.12 * (1 - spin) + pointerX * 0.4;
    const rx = bl(A.rx, w) + pointerY * 0.22;
    group.position.set(cur.x, cur.y, 0);
    group.scale.setScalar(cur.s);
    group.rotation.set(rx, ry, 0);

    const inStack = stackProgress > 0.005 && stackProgress < 0.995;
    const active = inStack ? (stackProgress < 0.34 ? 2 : stackProgress < 0.67 ? 1 : 0) : -1;
    if (active !== lastAct) {
      lastAct = active;
      if (active >= 0) cur.actW = 0.3;
    }
    cur.actW = lerp(cur.actW, inStack ? 1 : 0, 0.08);
    const u = mat.uniforms;
    u.uMorph.value = cur.morph;
    u.uTime.value = sp;
    u.uIntro.value = intro;
    u.uHeat.value = bl(A.heat, w);
    u.uAlpha.value = bl(A.alpha, w);
    u.uActive.value = active;
    u.uActW.value = cur.actW * w[1];
    u.uMouse.value.set(options.coarse ? 2 : ndcX, options.coarse ? 2 : ndcY);
    renderer.render(scene, camera);

    group.updateMatrixWorld(true);
    for (let L = 0; L < 3; L++) {
      const el = labels[L];
      if (!el) continue;
      tmp.set(1.9, (L - 1) * 1.15, 0).applyMatrix4(group.matrixWorld).project(camera);
      const px = (tmp.x * 0.5 + 0.5) * window.innerWidth;
      const py = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
      const op = Math.min(1, Math.max(0, (w[1] - 0.8) * 5)) * (active === L ? 1 : 0.4);
      el.style.opacity = String(op);
      el.style.transform = `translate(${Math.min(px + 14, window.innerWidth - 190)}px,${py - 8}px)`;
    }
  };

  window.addEventListener("resize", resize);
  window.addEventListener("pointermove", onPointer, { passive: true });
  document.addEventListener("visibilitychange", onVis);
  resize();
  tick();

  return {
    setIntro: (value) => {
      intro = value;
    },
    setMorphTarget: (value) => {
      morphTarget = value;
    },
    setStack: (progress) => {
      stackProgress = progress;
    },
    dispose: () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      document.removeEventListener("visibilitychange", onVis);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    },
  };
}
