import { Suspense, memo, useCallback, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GenesisCore } from '../three/GenesisCore';
import { CITY_LIGHT, LullabyCity } from '../three/LullabyCity';
import { story } from '../three/story';

const { smoothstep } = THREE.MathUtils;

// Constants, not literals: the canvas re-applies these props whenever they change identity.
const CAMERA = { position: [0, 2, 20] as [number, number, number], fov: 40, near: 0.5, far: 1000 };
const GL = { antialias: true, powerPreference: 'high-performance' as const };
const DPR_PHONE: [number, number] = [1, 1.5];
const DPR_DESKTOP: [number, number] = [1, 1.75];

type Vec3 = [number, number, number];
/** The camera's walk down the page: where it stands and what it looks at, by scroll (0 the top, 1 the end). */
const PATH: Array<{ at: number; eye: Vec3; look: Vec3 }> = [
  { at: 0, eye: [0, 2, 20], look: [0, 0, -100] },
  { at: 0.5, eye: [0, 5, 24], look: [0, 3, -100] },
  { at: 1, eye: [0, 8, 30], look: [0, 10, -100] }
];

const eye = new THREE.Vector3();
const look = new THREE.Vector3();
const next = new THREE.Vector3();

/** Moves the camera along the path as the page scrolls, eased, with a little pointer parallax. */
function CameraRig() {
  const aim = useRef(new THREE.Vector3(...PATH[0].look));
  useFrame(({ camera }, delta) => {
    let i = 0;
    while (i < PATH.length - 2 && story.scroll > PATH[i + 1].at) i++;
    const a = PATH[i];
    const b = PATH[i + 1];
    const t = smoothstep(story.scroll, a.at, b.at);
    eye.fromArray(a.eye).lerp(next.fromArray(b.eye), t);
    look.fromArray(a.look).lerp(next.fromArray(b.look), t);
    eye.x += story.pointer.x * 1.5;
    eye.y -= story.pointer.y * 0.8;
    const k = 1 - Math.exp(-2.5 * delta);
    camera.position.lerp(eye, k);
    aim.current.lerp(look, k);
    camera.lookAt(aim.current);
  });
  return null;
}

/** Measures the frame rate for two seconds after the first; below 45 a second, renders at 1x pixels instead. */
function FrameBudget() {
  const sample = useRef({ frames: 0, time: 0, done: false });
  useFrame((state, delta) => {
    const s = sample.current;
    if (s.done || state.clock.elapsedTime < 1 || delta > 0.25) return;
    s.frames += 1;
    s.time += delta;
    if (s.time < 2) return;
    s.done = true;
    if (s.frames / s.time < 45) state.setDpr(1);
  });
  return null;
}

/**
 * The landing page's backdrop: the city, filling the window behind the page's glass panels, and the
 * Genesis Core floating in front of it. The camera follows the scroll. With `still` (the visitor prefers
 * reduced motion) it draws one frame and stays. Fades in once the model has loaded.
 */
function LandingScene({ dark, still }: { dark: boolean; still: boolean }) {
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const phone = window.innerWidth < 768;
  const light = dark ? CITY_LIGHT.dark : CITY_LIGHT.light;
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-stage pointer-events-none transition-opacity duration-1000 ease-out"
      style={{ opacity: ready ? 1 : 0 }}
    >
      <Canvas
        frameloop={still ? 'demand' : 'always'}
        dpr={phone ? DPR_PHONE : DPR_DESKTOP}
        camera={CAMERA}
        gl={GL}
        flat
      >
        <color attach="background" args={[light.sky]} />
        <fog attach="fog" args={[light.sky, 0, 500]} />
        {!still && <CameraRig />}
        {!still && <FrameBudget />}
        {/* After the camera rig, so the core follows this frame's camera, not the last one. */}
        <GenesisCore dark={dark} still={still} />
        <Suspense fallback={null}>
          <LullabyCity tint={light.tint} still={still} onReady={onReady} />
        </Suspense>
      </Canvas>
    </div>
  );
}

export default memo(LandingScene);
