import { useEffect, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import cityUrl from './red-city.glb?url';
import { story } from './story';

/*
 * The landing page's city, staged after Poimandres's "Lullaby City" example (MIT):
 * https://github.com/pmndrs/examples/tree/main/examples/lulaby-city
 * Model: "Red City" by jemepousse, CC BY 4.0, https://sketchfab.com/models/356c773c4b9a45d8b9d4aa04c60ecb27
 * The licence needs the credit the landing page shows in its last section: keep it while the model stays.
 */

/** The sky and fog the city fades into, and the tint on its buildings, per theme. */
export const CITY_LIGHT = {
  light: { sky: '#CC7B32', tint: '#FFFFFF' },
  dark: { sky: '#2A1E18', tint: '#9A8A80' }
};

const { damp } = THREE.MathUtils;
// The model's meshes are Draco-compressed; three.js's own decoder is served from public/draco.
const draco = new DRACOLoader().setDecoderPath(`${import.meta.env.BASE_URL}draco/`);
const withDraco = (loader: GLTFLoader) => {
  loader.setDRACOLoader(draco);
};

/** Radians a second the city turns by itself, and how far scrolling the whole page turns it. */
const IDLE_TURN = 0.04;
const SCROLL_TURN = Math.PI * 0.9;
/** The example's red sun, in this group's units (the example placed it inside the model's -90° turn). */
const SUN_AT: [number, number, number] = [250000, 50000, 200000];

/** The city, turning slowly in its fog; the page's scroll turns it further. Still when `still` is set. */
export function LullabyCity({ tint, still, onReady }: { tint: string; still: boolean; onReady: () => void }) {
  const { scene } = useLoader(GLTFLoader, cityUrl, withDraco);
  const city = useRef<THREE.Group>(null!);

  // One unlit material, shared by the city's four meshes: tinting it dims the whole city for the night.
  useEffect(() => {
    scene.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) (mesh.material as THREE.MeshBasicMaterial).color.set(tint);
    });
  }, [scene, tint]);

  useEffect(onReady, [onReady]);

  useFrame(({ clock }, delta) => {
    if (still) return;
    const turn = clock.elapsedTime * IDLE_TURN + story.scroll * SCROLL_TURN;
    city.current.rotation.y = damp(city.current.rotation.y, turn, 2, delta);
  });

  return (
    <group ref={city} scale={0.001} position={[0, 0, -100]}>
      <primitive object={scene} />
      <mesh position={SUN_AT}>
        <sphereGeometry args={[30000, 32, 32]} />
        <meshBasicMaterial color="#FF1020" />
      </mesh>
    </group>
  );
}
