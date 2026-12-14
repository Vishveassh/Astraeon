"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { Asteroid } from "../lib/mockData";

type Props = {
  asteroids: Asteroid[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const COLORS = { moon: 0xece7da, dust: 0x8e97ad, earth: 0x6fb4ff, ember: 0xff7a59 };
const PATH_HALF_LENGTH = 16;

// Distance from Earth (in Moon distances) to scene units. Log-style scale so
// both a 0.4 and a 30 Moon-distance flyby fit on screen. The Moon's own ring
// sits at orbitRadius(1).
const orbitRadius = (ld: number) => 3 + 3.2 * Math.log2(1 + ld);

type Rock = {
  asteroid: Asteroid;
  group: THREE.Group;
  marker: THREE.Mesh;
  glow: THREE.Sprite;
  hit: THREE.Mesh;
  path: THREE.Line;
  base: THREE.Vector3;
  tangent: THREE.Vector3;
  approachMs: number;
  size: number;
};

function makeRing(radius: number, color: number, opacity: number) {
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
  }
  return new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity })
  );
}

function makeGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(255,255,255,1)");
  g.addColorStop(0.25, "rgba(255,255,255,0.35)");
  g.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(canvas);
}

export default function OrbitScene({ asteroids, selectedId, onSelect }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<{ setSelected: (id: string | null) => void } | null>(null);
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  // Build the scene once per set of asteroids.
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 600);
    camera.position.set(0, 10, 28);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.display = "block";
    // Let vertical swipes scroll the page on phones; horizontal drags rotate.
    renderer.domElement.style.touchAction = "pan-y";
    mount.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.enablePan = false;
    controls.minDistance = 8;
    controls.maxDistance = 60;
    controls.autoRotate = !reduceMotion;
    controls.autoRotateSpeed = 0.25;

    // Light: one low sun, so Earth has a calm day/night edge.
    scene.add(new THREE.AmbientLight(0x6f8fc0, 0.35));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(30, 10, 20);
    scene.add(sun);

    // Earth, a faint graticule, and an atmosphere glow.
    const earth = new THREE.Mesh(
      new THREE.SphereGeometry(1, 64, 64),
      new THREE.MeshStandardMaterial({ color: 0x14315a, roughness: 0.9, emissive: 0x050d1f })
    );
    scene.add(earth);
    earth.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(1.004, 24, 16),
        new THREE.MeshBasicMaterial({ color: COLORS.earth, wireframe: true, transparent: true, opacity: 0.07 })
      )
    );
    scene.add(
      new THREE.Mesh(
        new THREE.SphereGeometry(1.18, 48, 48),
        new THREE.ShaderMaterial({
          vertexShader: `varying vec3 vNormal;
            void main() {
              vNormal = normalize(normalMatrix * normal);
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            }`,
          fragmentShader: `varying vec3 vNormal;
            void main() {
              float d = max(0.0, 0.62 - dot(vNormal, vec3(0.0, 0.0, 1.0)));
              float i = pow(d, 2.5) * 0.6;
              gl_FragColor = vec4(0.43, 0.71, 1.0, 1.0) * i;
            }`,
          side: THREE.BackSide,
          blending: THREE.AdditiveBlending,
          transparent: true,
          depthWrite: false,
        })
      )
    );

    // Rings at 1, 5 and 20 Moon distances. The 1-ring is the Moon's orbit.
    const moonRadius = orbitRadius(1);
    scene.add(makeRing(moonRadius, COLORS.moon, 0.38));
    scene.add(makeRing(orbitRadius(5), COLORS.dust, 0.14));
    scene.add(makeRing(orbitRadius(20), COLORS.dust, 0.1));

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 24, 24),
      new THREE.MeshStandardMaterial({ color: 0xcfc9bb, roughness: 1 })
    );
    scene.add(moon);

    // Stars.
    const starPositions: number[] = [];
    for (let i = 0; i < 900; i++) {
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)
        .normalize()
        .multiplyScalar(150 + Math.random() * 100);
      starPositions.push(v.x, v.y, v.z);
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    scene.add(
      new THREE.Points(
        starGeometry,
        new THREE.PointsMaterial({ color: 0xaab4d0, size: 1.3, sizeAttenuation: false, transparent: true, opacity: 0.75 })
      )
    );

    // Asteroids. Each follows a straight flyby line whose nearest point to
    // Earth is its miss distance. Position along the line comes from the time
    // left until closest approach, so it crosses that point exactly on time.
    const glowTexture = makeGlowTexture();
    const rocks: Rock[] = asteroids.map((asteroid, i) => {
      const theta = i * 2.399 + 0.6;
      const phi = Math.sin(i * 1.7) * 0.22;
      const r = orbitRadius(asteroid.missDistanceLD);
      const base = new THREE.Vector3(
        Math.cos(theta) * Math.cos(phi),
        Math.sin(phi),
        Math.sin(theta) * Math.cos(phi)
      ).multiplyScalar(r);
      const tangent = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), base).normalize();

      const color = new THREE.Color(asteroid.hazardous ? COLORS.ember : COLORS.moon);
      const size = 0.07 + 0.06 * Math.log10(asteroid.diameterM / 10 + 1);

      const marker = new THREE.Mesh(new THREE.SphereGeometry(size, 16, 16), new THREE.MeshBasicMaterial({ color }));
      const glow = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowTexture,
          color,
          transparent: true,
          opacity: 0.7,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      glow.scale.setScalar(size * 9);
      const hit = new THREE.Mesh(
        new THREE.SphereGeometry(0.55, 8, 8),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
      );
      hit.userData.id = asteroid.id;

      const group = new THREE.Group();
      group.add(marker, glow, hit);

      const path = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([
          base.clone().addScaledVector(tangent, -PATH_HALF_LENGTH),
          base.clone().addScaledVector(tangent, PATH_HALF_LENGTH),
        ]),
        new THREE.LineBasicMaterial({ color: COLORS.dust, transparent: true, opacity: 0.14 })
      );

      scene.add(path, group);
      return { asteroid, group, marker, glow, hit, path, base, tangent, approachMs: Date.parse(asteroid.approachDate), size };
    });

    const setSelected = (id: string | null) => {
      rocks.forEach((rock) => {
        const selected = rock.asteroid.id === id;
        const pathMaterial = rock.path.material as THREE.LineBasicMaterial;
        pathMaterial.opacity = selected ? 0.65 : 0.14;
        pathMaterial.color.setHex(selected ? COLORS.earth : COLORS.dust);
        rock.marker.scale.setScalar(selected ? 1.7 : 1);
        rock.glow.scale.setScalar(rock.size * (selected ? 15 : 9));
      });
    };
    apiRef.current = { setSelected };

    // Picking: click an asteroid to select it (ignore drags).
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const hitTargets = rocks.map((rock) => rock.hit);
    const pick = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(pointer, camera);
      const found = raycaster.intersectObjects(hitTargets, false)[0];
      return found ? (found.object.userData.id as string) : null;
    };
    let downX = 0;
    let downY = 0;
    const onDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;
      const id = pick(e);
      if (id) onSelectRef.current(id);
    };
    const onMove = (e: PointerEvent) => {
      if (e.buttons !== 0) return;
      renderer.domElement.style.cursor = pick(e) ? "pointer" : "grab";
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);
    renderer.domElement.addEventListener("pointermove", onMove);

    // Sizing.
    const resize = () => {
      const w = mount.clientWidth;
      const h = mount.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    if (camera.aspect < 0.8) camera.position.multiplyScalar(1.45); // portrait phones
    const observer = new ResizeObserver(resize);
    observer.observe(mount);

    // Animation loop.
    const start = performance.now();
    let frame = 0;
    const tick = () => {
      const nowMs = Date.now();
      rocks.forEach((rock) => {
        const hoursLeft = (rock.approachMs - nowMs) / 3_600_000;
        const along = 6.5 * Math.log10(1 + Math.abs(hoursLeft));
        const s = hoursLeft > 0 ? -along : along;
        rock.group.position.copy(rock.base).addScaledVector(rock.tangent, s);
      });
      const t = (performance.now() - start) / 1000;
      const moonAngle = reduceMotion ? 1 : t * 0.05;
      moon.position.set(Math.cos(moonAngle) * moonRadius, 0, Math.sin(moonAngle) * moonRadius);
      if (!reduceMotion) earth.rotation.y += 0.0008;
      controls.update();
      renderer.render(scene, camera);
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      renderer.domElement.removeEventListener("pointermove", onMove);
      controls.dispose();
      scene.traverse((obj) => {
        const o = obj as THREE.Mesh;
        o.geometry?.dispose();
        const material = o.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(material)) material.forEach((m) => m.dispose());
        else material?.dispose();
      });
      glowTexture.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      apiRef.current = null;
    };
  }, [asteroids]);

  // Highlight the selected asteroid (also re-applies after a scene rebuild).
  useEffect(() => {
    apiRef.current?.setSelected(selectedId);
  }, [selectedId, asteroids]);

  return <div ref={mountRef} className="h-full w-full" aria-hidden="true" />;
}
