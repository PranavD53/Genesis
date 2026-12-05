import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { palette } from '../../design-system/tokens';
import { NOVA_ROLES } from '../opening/landingContent';
import { type SectionId, ringsFor, story } from './story';

/*
 * The Genesis Core: the mark (an amber core inside two rings) made glass, floating in front of the city.
 * It changes with the page: two rings in the hero, one orbit for each part of the plan in "how", Nova's
 * team circling it in "nova" and "run", tucked into a corner beside the wide sections, and a flower of
 * rings opening around the last call to action.
 */

const { lerp, degToRad, smoothstep } = THREE.MathUtils;

/** How far in front of the camera the core floats. Poses are fractions of the view at this depth. */
const DEPTH = 12;
/** The core's radius at size 1. */
const R = 1.2;

type Pose = { x: number; y: number; s: number };
/** Where the core sits in each section: x and y as fractions of the half-window (1 is the right or top edge), s its size. */
const WIDE: Record<SectionId, Pose> = {
  top: { x: 0.5, y: 0.02, s: 1.25 },
  how: { x: -0.5, y: 0, s: 1 },
  nova: { x: 0.5, y: 0, s: 1 },
  run: { x: -0.5, y: 0.02, s: 0.9 },
  capabilities: { x: 0.86, y: 0.74, s: 0.32 },
  workspace: { x: -0.86, y: 0.74, s: 0.32 },
  begin: { x: 0, y: 0, s: 1 }
};
// Below 1024px the panels fill the width, so the core waits above them.
const corner: Pose = { x: 0.5, y: 0.7, s: 0.28 };
const NARROW: Record<SectionId, Pose> = {
  top: { x: 0, y: 0.58, s: 0.6 },
  how: corner,
  nova: corner,
  run: corner,
  capabilities: corner,
  workspace: corner,
  begin: { x: 0, y: 0, s: 0.55 }
};

/** One orbit for each part of the plan; the first two are the mark's rings. Radii in core radii. */
const RINGS: Array<{ r: number; tilt: [number, number, number] }> = [
  { r: 1.45, tilt: [0.18, 0.1, 0] },
  { r: 1.8, tilt: [-0.12, 0.2, 0.4] },
  { r: 2.05, tilt: [1.1, 0.3, 0.2] },
  { r: 2.3, tilt: [0.5, -0.9, 0.6] },
  { r: 2.55, tilt: [-0.7, 0.6, -0.3] },
  { r: 2.8, tilt: [1.35, -0.2, 1.1] }
];
const RING_POINTS = 160;

/** The flower: whorls of circles through the core (a rosette), each circle's radius in core radii. */
const WHORLS = [
  { count: 12, r: 1.5, turn: 0 },
  { count: 6, r: 0.95, turn: Math.PI / 6 }
];

/** A soft round dot, for the particles and the glow. */
function dotTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.5)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function buildCore() {
  const dot = dotTexture();
  const rig = new THREE.Group();
  const pose = new THREE.Group();
  const spin = new THREE.Group();
  const bloom = new THREE.Group();
  rig.add(pose);
  pose.add(spin, bloom);

  // The core: amber liquid glass. Glass draws after everything solid; clearing depth first keeps the
  // city's buildings from ever cutting through it, while the core's parts still hide behind each other.
  const sphere = new THREE.Mesh(
    new THREE.SphereGeometry(R, 64, 48),
    new THREE.MeshPhysicalMaterial({
      color: '#FFF1E0',
      transmission: 1,
      thickness: R * 1.4,
      roughness: 0.05,
      ior: 1.45,
      dispersion: 3,
      iridescence: 0.35,
      iridescenceIOR: 1.3,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      attenuationColor: new THREE.Color(palette.apricot),
      attenuationDistance: R * 2
    })
  );
  sphere.renderOrder = 1;
  sphere.onBeforeRender = renderer => renderer.clearDepth();

  // Inside it, a gold knot (seen through the glass) and a swirl of sparks.
  const nucleus = new THREE.Mesh(
    new THREE.TorusKnotGeometry(R * 0.32, R * 0.07, 160, 16, 2, 3),
    new THREE.MeshStandardMaterial({ color: palette.apricot, metalness: 1, roughness: 0.22, emissive: palette.amber, emissiveIntensity: 0.25 })
  );
  const sparkPositions = new Float32Array(320 * 3);
  const v = new THREE.Vector3();
  for (let i = 0; i < 320; i++) v.randomDirection().multiplyScalar(R * 0.85 * Math.cbrt(Math.random())).toArray(sparkPositions, i * 3);
  const sparkGeometry = new THREE.BufferGeometry();
  sparkGeometry.setAttribute('position', new THREE.BufferAttribute(sparkPositions, 3));
  const sparks = new THREE.Points(
    sparkGeometry,
    new THREE.PointsMaterial({
      map: dot,
      color: palette.apricot,
      size: 0.12,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: THREE.AdditiveBlending
    })
  );
  sparks.renderOrder = 5;

  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: dot, color: palette.apricot, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  glow.scale.setScalar(R * 4.2);
  glow.position.z = -R * 0.6;

  const ringMaterial = new THREE.LineBasicMaterial({ color: palette.apricot, transparent: true, opacity: 0.75, depthWrite: false });
  /** A circle of radius r (core radii) as a line, drawn from angle `from`, so it can draw itself in. */
  const circle = (r: number, from = 0) => {
    const points = Array.from({ length: RING_POINTS + 1 }, (_, i) => {
      const a = from + (i / RING_POINTS) * Math.PI * 2;
      return new THREE.Vector3(Math.cos(a) * r * R, Math.sin(a) * r * R, 0);
    });
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), ringMaterial);
    line.renderOrder = 4;
    return line;
  };
  const rings = RINGS.map(({ r, tilt }) => {
    const line = circle(r);
    line.rotation.set(...tilt);
    return line;
  });

  // Nova's team: one glass bead per role, each riding an orbit.
  const beadGeometry = new THREE.SphereGeometry(R * 0.13, 32, 24);
  const agents = NOVA_ROLES.map((_, i) => {
    const bead = new THREE.Mesh(
      beadGeometry,
      new THREE.MeshPhysicalMaterial({
        color: palette.porcelain,
        transmission: 1,
        thickness: R * 0.25,
        roughness: 0.1,
        ior: 1.5,
        iridescence: 0.6,
        emissive: palette.apricot,
        emissiveIntensity: 0
      })
    );
    bead.renderOrder = 2;
    return { bead, ring: RINGS.length - 1 - (i % RINGS.length), phase: i * 2.4, speed: 0.22 + (i % 3) * 0.08, lift: 0 };
  });

  // The flower: circles through the core, each drawn outward from the core, like the mark's rings multiplied.
  const petals = WHORLS.flatMap(({ count, r, turn }) =>
    Array.from({ length: count }, (_, i) => {
      const a = turn + (i / count) * Math.PI * 2;
      const petal = circle(r, a + Math.PI);
      petal.position.set(Math.cos(a) * r * R, Math.sin(a) * r * R, 0);
      bloom.add(petal);
      return petal;
    })
  );

  spin.add(sphere, nucleus, sparks, ...rings, ...agents.map(a => a.bead));
  pose.add(glow);
  pose.position.set(0, 0, -DEPTH);
  pose.scale.setScalar(WIDE.top.s);

  const physical = [sphere.material, ...agents.map(a => a.bead.material)];
  return { rig, pose, spin, bloom, nucleus, sparks, glow, rings, agents, petals, physical, ringMaterial, dot };
}

const target = new THREE.Vector3();

/** The Genesis Core. `still` holds it in its hero pose; `dark` dims its reflections for the night city. */
export function GenesisCore({ dark, still }: { dark: boolean; still: boolean }) {
  const { gl, scene, size, invalidate } = useThree();
  const core = useMemo(buildCore, []);
  const state = useMemo(() => ({ draw: RINGS.map((_, i): number => (i < 2 ? 1 : 0)), agents: 0, bloom: 0, hover: 0 }), []);

  // Studio light for the glass to reflect; the city's unlit material ignores it.
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const environment = pmrem.fromScene(room, 0.04).texture;
    scene.environment = environment;
    invalidate();
    return () => {
      scene.environment = null;
      environment.dispose();
      room.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, invalidate]);

  // Refraction is soft anyway: a smaller transmission buffer costs less on phones.
  useEffect(() => {
    gl.transmissionResolutionScale = size.width < 768 ? 0.5 : 0.75;
  }, [gl, size.width]);

  useEffect(() => {
    for (const material of core.physical) material.envMapIntensity = dark ? 0.7 : 1.1;
    // Apricot lines vanish into the light theme's orange sky; porcelain ones hold.
    core.ringMaterial.color.set(dark ? palette.apricot : palette.porcelain);
    invalidate();
  }, [core, dark, invalidate]);

  useEffect(
    () => () => {
      core.rig.traverse(node => {
        const { geometry, material } = node as THREE.Mesh;
        // Sprites share one geometry across three.js; it is not ours to dispose.
        if (!(node instanceof THREE.Sprite)) geometry?.dispose();
        (material as THREE.Material | undefined)?.dispose();
      });
      core.dot.dispose();
    },
    [core]
  );

  useFrame(({ camera, clock }, delta) => {
    const cam = camera as THREE.PerspectiveCamera;
    const t = clock.elapsedTime;
    const ease = (lambda: number) => (still ? 1 : 1 - Math.exp(-lambda * delta));
    const { rig, pose, spin, bloom, nucleus, sparks, glow, rings, agents, petals } = core;
    const section = still ? 'top' : story.section;

    // Ride with the camera, so the core keeps its place on screen while the city moves behind it.
    rig.position.copy(cam.position);
    rig.quaternion.copy(cam.quaternion);
    const halfH = DEPTH * Math.tan(degToRad(cam.fov / 2));
    const halfW = halfH * (size.width / size.height);
    const p = (size.width < 1024 ? NARROW : WIDE)[section];

    target.set(
      p.x * halfW + story.pointer.x * 0.3,
      p.y * halfH - story.pointer.y * 0.2 + (still ? 0 : Math.sin(t * 0.7) * 0.08),
      -DEPTH
    );
    pose.position.lerp(target, ease(2.4));

    // The pointer over the core spins it up and brightens it.
    const reach = R * pose.scale.x * 1.15;
    const over = Math.hypot(story.pointer.x * halfW - pose.position.x, -story.pointer.y * halfH - pose.position.y) < reach;
    state.hover = lerp(state.hover, over ? 1 : 0, ease(4));
    pose.scale.setScalar(lerp(pose.scale.x, p.s * (1 + state.hover * 0.05), ease(2.4)));

    if (!still) {
      spin.rotation.y += delta * (0.15 + state.hover * 0.9);
      spin.rotation.x = Math.sin(t * 0.25) * 0.15;
      nucleus.rotation.x += delta * 0.4;
      nucleus.rotation.y += delta * 0.25;
      sparks.rotation.y -= delta * 0.35;
      bloom.rotation.z += delta * 0.05;
    }

    const drawn = ringsFor(section, story.step);
    rings.forEach((ring, i) => {
      state.draw[i] = lerp(state.draw[i], i < drawn ? 1 : 0, ease(2.5));
      ring.geometry.setDrawRange(0, Math.ceil(state.draw[i] * (RING_POINTS + 1)));
      ring.visible = state.draw[i] > 0.002;
    });

    state.agents = lerp(state.agents, section === 'nova' || section === 'run' ? 1 : 0, ease(2));
    agents.forEach((agent, i) => {
      agent.lift = lerp(agent.lift, i === story.role ? 1 : 0, ease(4));
      const { r } = RINGS[agent.ring];
      const a = agent.phase + (still ? 0 : t * agent.speed);
      agent.bead.position.set(Math.cos(a) * r * R, Math.sin(a) * r * R, 0).applyEuler(rings[agent.ring].rotation);
      agent.bead.scale.setScalar(state.agents * (1 + agent.lift * 0.8));
      agent.bead.visible = state.agents > 0.01;
      (agent.bead.material as THREE.MeshPhysicalMaterial).emissiveIntensity = agent.lift * 0.9;
    });

    state.bloom = lerp(state.bloom, section === 'begin' ? 1 : 0, ease(1.4));
    const open = smoothstep(state.bloom, 0, 1);
    bloom.visible = state.bloom > 0.005;
    // Petal by petal, around the flower.
    petals.forEach((petal, i) => {
      const from = (i / petals.length) * 0.5;
      petal.geometry.setDrawRange(0, Math.ceil(smoothstep(open, from, from + 0.5) * (RING_POINTS + 1)));
    });
    sparks.scale.setScalar(1 + open * 1.6);
    glow.material.opacity = (dark ? 0.6 : 0.35) + state.hover * 0.25 + open * 0.2;
  });

  return <primitive object={core.rig} />;
}
