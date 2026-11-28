"use client";

import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import * as THREE from "three";
import type { MotionValue } from "framer-motion";
import { characterPose } from "./timeline";
import { CHARACTER_ASSET } from "./character-asset";

type SceneProps = {
  progress: MotionValue<number>;
  pointer: { current: { x: number; y: number } };
  onReady: () => void;
  onError: () => void;
};

function Character({ progress, pointer, onReady, onError }: SceneProps) {
  const gltf = useLoader(GLTFLoader, CHARACTER_ASSET.url);
  const { camera, gl } = useThree();
  const rig = useMemo(() => {
    const copy = clone(gltf.scene);
    copy.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) mesh.frustumCulled = false;
      mesh.material = Array.isArray(mesh.material) ? mesh.material.map(m => m.clone()) : mesh.material.clone();
    });
    return copy;
  }, [gltf.scene]);
  const eyes = useMemo(() => {
    const materials = new Set<THREE.MeshStandardMaterial>();
    rig.traverse(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh) return;
      const list = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of list) {
        const standard = material as THREE.MeshStandardMaterial;
        if (standard.isMeshStandardMaterial && CHARACTER_ASSET.eyeMaterials.includes(standard.name)) materials.add(standard);
      }
    });
    return [...materials].map(material => ({ material, base: material.emissive.clone(), intensity: material.emissiveIntensity }));
  }, [rig]);
  const root = useRef<THREE.Group>(null);
  const mixer = useMemo(() => new THREE.AnimationMixer(rig), [rig]);
  const clip = gltf.animations.find(item => item.name === CHARACTER_ASSET.clip);
  const bounds = useMemo(() => {
    let hasSkin = false;
    rig.traverse(node => { if ((node as THREE.SkinnedMesh).isSkinnedMesh) hasSkin = true; });
    const box = new THREE.Box3().setFromObject(rig);
    const size = box.getSize(new THREE.Vector3());
    if (!hasSkin || !Number.isFinite(size.y) || size.y <= 0 || !clip || clip.duration <= 0) {
      throw new Error("Character asset must have a skinned mesh and the DomainExpansion animation.");
    }
    const center = box.getCenter(new THREE.Vector3());
    return { scale: 2 / size.y, center, floor: box.min.y };
  }, [rig, clip]);
  const actionRef = useRef<THREE.AnimationAction | null>(null);
  const gaze = useMemo(() => new THREE.Vector3(), []);
  const targetEye = useMemo(() => new THREE.Color("#78b5ff"), []);

  useEffect(() => {
    if (!clip) return;
    const action = mixer.clipAction(clip);
    action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    action.play();
    actionRef.current = action;
    onReady();
    const lost = (event: Event) => { event.preventDefault(); onError(); };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => {
      gl.domElement.removeEventListener("webglcontextlost", lost);
      actionRef.current = null;
      mixer.stopAllAction();
      mixer.uncacheRoot(rig);
    };
  }, [clip, gl, mixer, rig, onReady, onError]);

  useFrame(() => {
    const p = characterPose(progress.get());
    if (root.current) {
      root.current.position.y = -2.7 * (1 - p.rise) - p.exit * 0.25;
      root.current.rotation.y = THREE.MathUtils.lerp(-0.18, 0.015, p.closeup);
    }
    if (clip && actionRef.current) {
      // Reset the action's terminal pause so backward scrolling is deterministic.
      actionRef.current.enabled = true;
      actionRef.current.paused = false;
      mixer.setTime(p.gesture * clip.duration * 0.99999);
    }
    const eyePower = Math.max(0, p.closeup * (1 - p.exit));
    for (const { material, base, intensity } of eyes) {
      material.emissive.copy(base).lerp(targetEye, eyePower * 0.8);
      material.emissiveIntensity = intensity + eyePower * 1.7;
    }
    camera.position.set(
      pointer.current.x * 0.12 + p.domain * 0.12,
      1.05 + p.closeup * 0.39 + pointer.current.y * 0.06,
      4.65 - p.closeup * 2.22,
    );
    gaze.set(-0.06 * p.closeup, 1.0 + p.closeup * 0.56, 0);
    camera.lookAt(gaze);
  });

  return (
    <group ref={root}>
      <group scale={bounds.scale}>
        <group position={[-bounds.center.x, -bounds.floor, -bounds.center.z]}>
          <primitive object={rig} dispose={null} />
        </group>
      </group>
    </group>
  );
}

export default function GojoScene(props: SceneProps) {
  return (
    <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1.05, 4.65], fov: 34, near: 0.1, far: 30 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}>
      <ambientLight intensity={0.8} />
      <directionalLight position={[3, 4, 4]} intensity={2.0} color="#f2f4ff" />
      <directionalLight position={[-3, 2, -3]} intensity={3.2} color="#77aaff" />
      <directionalLight position={[-3, 1, 2]} intensity={0.4} color="#b3a9db" />
      <Suspense fallback={null}><Character {...props} /></Suspense>
    </Canvas>
  );
}
