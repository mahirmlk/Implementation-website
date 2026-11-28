import * as THREE from "three";

/** Original, procedural fan-art sculpture. Coordinates are in metres, facing +Z.
 * Named shoulder / elbow / wrist groups form a rigid articulation rig.
 * Run npm run model:gojo to rebuild the portable GLB from this source. */
export function createGojoModel() {
  const root = new THREE.Group();
  root.name = "Satoru_Gojo";
  const skin = new THREE.MeshStandardMaterial({ color: "#d8d5cf", roughness: 0.82 });
  const hair = new THREE.MeshStandardMaterial({ color: "#f4f4f0", roughness: 0.74 });
  const cloth = new THREE.MeshStandardMaterial({ color: "#141417", roughness: 0.91 });
  const seam = new THREE.MeshStandardMaterial({ color: "#353539", roughness: 0.95 });
  const ink = new THREE.MeshStandardMaterial({ color: "#08080a", roughness: 1 });
  const white = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.65 });
  const iris = new THREE.MeshStandardMaterial({ color: "#888e92", roughness: 0.35 });
  type V = [number, number, number];
  const ellipsoid = (parent: THREE.Object3D, name: string, pos: V, scale: V, material: THREE.Material) => {
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 16), material);
    mesh.name = name;
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    parent.add(mesh);
    return mesh;
  };
  const line = (parent: THREE.Object3D, points: V[], radius: number, material: THREE.Material) => {
    const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
    const mesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, radius, 6, false), material);
    parent.add(mesh);
    return mesh;
  };
  const limb = (parent: THREE.Object3D, name: string, a: V, b: V, r1: number, r2: number, material: THREE.Material) => {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r2, r1, start.distanceTo(end), 16), material);
    mesh.name = name;
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), end.sub(start).normalize());
    parent.add(mesh);
    return mesh;
  };
  // A tailored silhouette, with individually modelled collar and cloth folds.
  ellipsoid(root, "Jacket", [0, 0.42, 0], [0.63, 0.83, 0.3], cloth);
  ellipsoid(root, "Shoulders", [0, 0.94, 0], [0.78, 0.28, 0.31], cloth);
  limb(root, "Waist", [0, -0.45, 0], [0, 0.25, 0], 0.43, 0.48, cloth).scale.z = 0.65;
  for (const side of [-1, 1]) {
    limb(root, "Trouser", [side * 0.26, -1.7, 0], [side * 0.25, -0.35, 0], 0.18, 0.25, cloth);
    ellipsoid(root, "Boot", [side * 0.26, -1.77, 0.09], [0.2, 0.15, 0.33], ink);
    line(root, [[side * 0.52, 0.7, 0.19], [side * 0.43, 0.3, 0.27], [side * 0.3, 0.12, 0.285]], 0.008, seam);
    line(root, [[side * 0.42, -0.1, 0.2], [side * 0.28, -0.2, 0.27], [side * 0.13, -0.23, 0.28]], 0.006, seam);
  }
  limb(root, "Neck", [0, 1.02, 0], [0, 1.5, 0], 0.15, 0.16, skin);
  for (const side of [-1, 1]) {
    const collar = ellipsoid(root, "Raised_collar", [side * 0.19, 1.19, 0.03], [0.22, 0.29, 0.26], cloth);
    collar.rotation.z = side * -0.22;
    line(root, [[side * 0.03, 0.82, 0.31], [side * 0.16, 1.09, 0.3], [side * 0.28, 1.38, 0.17]], 0.011, seam);
  }
  line(root, [[0.03, -0.3, 0.29], [0.04, 0.3, 0.3], [0.035, 0.87, 0.31]], 0.007, seam);
  const head = new THREE.Group(); head.name = "Head"; head.position.set(0, 1.65, 0.025); root.add(head);
  // Taper the lower half of the face into an angular anime jaw.
  const faceGeometry = new THREE.SphereGeometry(1, 40, 32);
  const positions = faceGeometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const y = positions.getY(i);
    positions.setXYZ(i, positions.getX(i) * 0.315 * (y < -0.15 ? 0.78 + (y + 1) * 0.26 : 1), y * 0.43, positions.getZ(i) * 0.265);
  }
  faceGeometry.computeVertexNormals();
  const face = new THREE.Mesh(faceGeometry, skin); face.name = "Face"; head.add(face);
  for (const side of [-1, 1]) {
    ellipsoid(head, "Ear", [side * 0.305, -0.015, -0.005], [0.055, 0.09, 0.045], skin);
    const eye = ellipsoid(head, "Eye", [side * 0.137, 0.055, 0.238], [0.089, 0.032, 0.019], white);
    eye.rotation.z = side * 0.12;
    ellipsoid(head, "Iris", [side * 0.131, 0.054, 0.257], [0.024, 0.028, 0.007], iris);
    ellipsoid(head, "Pupil", [side * 0.131, 0.054, 0.264], [0.009, 0.021, 0.004], ink);
    ellipsoid(head, "Eye_glint", [side * 0.131 - 0.007, 0.065, 0.268], [0.006, 0.007, 0.003], white);
    line(head, [[side * 0.055, 0.067, 0.25], [side * 0.14, 0.088, 0.256], [side * 0.224, 0.08, 0.212]], 0.006, ink);
    line(head, [[side * 0.06, 0.134, 0.233], [side * 0.14, 0.155, 0.232], [side * 0.235, 0.14, 0.19]], 0.012, hair);
  }
  ellipsoid(head, "Nose_bridge", [0, -0.005, 0.257], [0.027, 0.079, 0.043], skin);
  ellipsoid(head, "Nose_tip", [0, -0.061, 0.293], [0.035, 0.025, 0.026], skin);
  line(head, [[-0.103, -0.178, 0.223], [-0.025, -0.191, 0.247], [0.055, -0.181, 0.243], [0.105, -0.159, 0.222]], 0.005, ink);
  line(head, [[-0.043, -0.224, 0.225], [0, -0.229, 0.23], [0.04, -0.22, 0.226]], 0.003, seam);
  ellipsoid(head, "Hair_cap", [0, 0.25, -0.06], [0.34, 0.28, 0.28], hair);
  // Curved tapered locks, not a single conical hair shell.
  function lock(start: V, end: V, radius: number, bend: number) {
    const a = new THREE.Vector3(...start), b = new THREE.Vector3(...end);
    const axis = b.clone().sub(a).normalize();
    const tangent = new THREE.Vector3(0, 0, 1).cross(axis).normalize();
    const bitangent = axis.clone().cross(tangent).normalize();
    const vertices: number[] = [], indices: number[] = [];
    for (let j = 0; j <= 7; j++) {
      const t = j / 7;
      const center = a.clone().lerp(b, t); center.x += Math.sin(t * Math.PI) * bend;
      const r = radius * Math.pow(1 - t, 0.9) + 0.0005;
      for (let k = 0; k < 7; k++) {
        const angle = k / 7 * Math.PI * 2;
        const p = center.clone().addScaledVector(tangent, Math.cos(angle) * r).addScaledVector(bitangent, Math.sin(angle) * r * 0.53);
        vertices.push(p.x, p.y, p.z);
        if (j < 7) { const v = j * 7 + k, n = j * 7 + (k + 1) % 7; indices.push(v, n, v + 7, n, n + 7, v + 7); }
      }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(vertices, 3)); geo.setIndex(indices); geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, hair); mesh.name = "Hair_lock"; head.add(mesh);
  }
  for (let row = 0; row < 3; row++) for (let i = 0; i < 14; i++) {
    const a = i / 14 * Math.PI * 2 + row * 0.23;
    const x = Math.cos(a), z = Math.sin(a);
    lock([x * 0.25, 0.22 + row * 0.065, z * 0.2 - 0.055], [x * (0.43 - row * 0.055) + 0.06, 0.43 + row * 0.15 + Math.sin(i * 5) * 0.06, z * 0.31 - 0.075], 0.095 - row * 0.013, 0.045 * x);
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 0.067;
    lock([x, 0.33, 0.19], [x - 0.07, 0.095 + Math.abs(i - 4) * 0.015, 0.29 - Math.abs(x) * 0.15], 0.065, 0.025);
  }
  // Left arm rests at the side. Right arm articulates up to the domain seal.
  limb(root, "Left_sleeve", [-0.65, 0.9, 0], [-0.77, 0.24, 0.03], 0.17, 0.23, cloth);
  limb(root, "Left_forearm", [-0.77, 0.24, 0.03], [-0.64, -0.35, 0.13], 0.12, 0.17, cloth);
  ellipsoid(root, "Left_hand", [-0.63, -0.47, 0.14], [0.1, 0.17, 0.07], skin);
  const shoulder = new THREE.Group(); shoulder.name = "Right_shoulder"; shoulder.position.set(0.63, 0.91, 0); root.add(shoulder);
  limb(shoulder, "Right_sleeve", [0, 0, 0], [0.08, -0.56, 0], 0.21, 0.15, cloth);
  const elbow = new THREE.Group(); elbow.name = "Right_elbow"; elbow.position.set(0.08, -0.56, 0); shoulder.add(elbow);
  limb(elbow, "Right_forearm", [0, 0, 0], [0, -0.49, 0], 0.15, 0.105, cloth);
  const wrist = new THREE.Group(); wrist.name = "Right_wrist"; wrist.position.set(0, -0.54, 0); elbow.add(wrist);
  ellipsoid(wrist, "Palm", [0, -0.075, 0], [0.09, 0.12, 0.055], skin);
  // Two long crossed fingers; ring and little fingers curl into the palm.
  line(wrist, [[-0.045, -0.14, 0], [-0.019, -0.26, 0.02], [0.035, -0.39, 0.015]], 0.024, skin);
  line(wrist, [[0.014, -0.15, 0.015], [-0.009, -0.275, 0.057], [-0.048, -0.37, 0.048]], 0.025, skin);
  for (const x of [0.054, 0.087]) {
    line(wrist, [[x, -0.11, 0], [x, -0.19, 0.015], [x - 0.008, -0.17, 0.075], [x - 0.015, -0.115, 0.075]], 0.023, skin);
  }
  line(wrist, [[-0.075, -0.015, 0.015], [-0.105, -0.09, 0.065], [0.03, -0.105, 0.095]], 0.029, skin);
  root.userData = { author: "Original procedural fan art for this repository", character: "Satoru Gojo — Jujutsu Kaisen", rig: "Rigid named groups; GSAP runtime animation" };
  return root;
}
