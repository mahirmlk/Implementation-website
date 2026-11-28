"use client";

import { Suspense, useEffect, useRef } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as THREE from "three";
import gsap from "gsap";

function Character({ onReady, onComplete }: { onReady: () => void; onComplete: () => void }) {
  const { scene } = useLoader(GLTFLoader, "/models/gojo.glb");
  const { camera, gl } = useThree();
  const halo = useRef<THREE.Mesh>(null);
  useEffect(() => {
    const shoulder = scene.getObjectByName("Right_shoulder")!;
    const elbow = scene.getObjectByName("Right_elbow")!;
    const wrist = scene.getObjectByName("Right_wrist")!;
    const head = scene.getObjectByName("Head")!;
    scene.rotation.set(0, -0.38, 0);
    scene.position.set(0, -0.18, 0);
    shoulder.rotation.set(0, 0, -0.12);
    elbow.rotation.set(0, 0, 0);
    wrist.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, -0.055);
    camera.position.set(0, 1, 6.6);
    camera.lookAt(0, 0.55, 0);
    onReady();
    const timeline = gsap.timeline({ defaults: { ease: "power2.inOut" }, onComplete });
    timeline.to(scene.rotation, { y: 0.08, duration: 3.2 }, 0)
      .to(scene.position, { y: 0, duration: 1.8 }, 0)
      .to(camera.position, { z: 5.2, duration: 5.8, onUpdate: () => camera.lookAt(0, 0.65, 0) }, 0)
      .to(shoulder.rotation, { x: -0.25, z: -0.95, duration: 1.6 }, 1.05)
      .to(elbow.rotation, { x: -0.35, z: -2.2, duration: 1.7 }, 1.2)
      .to(wrist.rotation, { y: 0.3, z: -0.12, duration: 1.2 }, 1.7)
      .to(head.rotation, { z: 0.035, y: -0.08, duration: 1.4 }, 2.4)
      .to(scene.rotation, { y: -0.06, duration: 2.6 }, 3.2);
    if (halo.current) {
      timeline.fromTo(halo.current.scale, { x: 0.5, y: 0.5, z: 0.5 }, { x: 3.5, y: 3.5, z: 3.5, duration: 2.4 }, 3.1);
      timeline.fromTo(halo.current.material, { opacity: 0 }, { opacity: 0.32, duration: 0.8 }, 3.1)
        .to(halo.current.material, { opacity: 0, duration: 1.5 }, 4);
    }
    timeline.to({}, { duration: 0.8 }, 5.8);
    const lost = (event: Event) => { event.preventDefault(); onComplete(); };
    gl.domElement.addEventListener("webglcontextlost", lost);
    return () => { timeline.kill(); gl.domElement.removeEventListener("webglcontextlost", lost); };
  }, [scene, camera, gl, onReady, onComplete]);
  useFrame(({ clock }) => {
    // Breathing remains separate from the authored pose and camera timeline.
    const jacket = scene.getObjectByName("Jacket");
    if (jacket) jacket.scale.z = 0.3 + Math.sin(clock.elapsedTime * 1.9) * 0.003;
  });
  return <>
    <primitive object={scene} />
    <mesh ref={halo} position={[0, 0.8, -0.8]}>
      <torusGeometry args={[1, 0.006, 8, 128]} />
      <meshBasicMaterial color="#dadada" transparent opacity={0} depthWrite={false} />
    </mesh>
  </>;
}

export default function GojoScene(props: { onReady: () => void; onComplete: () => void }) {
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 1, 6.6], fov: 38 }} gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}>
    <ambientLight intensity={1.3} />
    <directionalLight position={[3, 5, 4]} intensity={3.2} />
    <directionalLight position={[-3, 2, -2]} intensity={4} />
    <directionalLight position={[-2, 0, 4]} intensity={0.5} />
    <Suspense fallback={null}><Character {...props} /></Suspense>
  </Canvas>;
}
