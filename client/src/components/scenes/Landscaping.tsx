import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { segmentEase, staggeredProgress } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function Landscaping({ progressRef }: ScenePartProps) {
  const waterRef = useRef<THREE.Mesh>(null);
  const deckElementsRef = useRef<THREE.Group>(null);
  const trunkInstRef = useRef<THREE.InstancedMesh>(null);
  const canopyInstRef = useRef<THREE.InstancedMesh>(null);
  const loungerInstRef = useRef<THREE.InstancedMesh>(null);

  const trees = useMemo(() => {
    const coords: Array<{ x: number; z: number; scale: number }> = [
      { x: -18.5, z: 4.5, scale: 1.2 },
      { x: -19.2, z: 10.2, scale: 1.1 },
      { x: -16.8, z: 15.5, scale: 1.25 },
      { x: -10.5, z: 18.2, scale: 0.95 },
      { x: 18.5, z: 4.5, scale: 1.2 },
      { x: 19.2, z: 10.2, scale: 1.15 },
      { x: 16.8, z: 15.5, scale: 1.2 },
      { x: 10.5, z: 18.2, scale: 0.95 },
      { x: -21.5, z: -4.2, scale: 1.35 },
      { x: 21.5, z: -4.2, scale: 1.35 },
      { x: -14.2, z: -9.5, scale: 1.3 },
      { x: 14.2, z: -9.5, scale: 1.3 },
      { x: -6.2, z: -10.5, scale: 1.4 },
      { x: 6.2, z: -10.5, scale: 1.4 },
    ];
    return coords;
  }, []);

  const loungers = useMemo(() => {
    const list: Array<{ x: number; z: number }> = [];
    for (const x of [-4.5, -2.5, 2.5, 4.5]) {
      list.push({ x, z: 17.1 });
    }
    for (const z of [10.4, 13.8]) {
      list.push({ x: -7.5, z });
      list.push({ x: 7.5, z });
    }
    return list;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useFrame(({ clock }) => {
    const p = progressRef.current;
    const poolT = segmentEase(p, 0.62, 0.69);
    const deckT = segmentEase(p, 0.64, 0.72);
    const treeT = segmentEase(p, 0.65, 0.74);

    if (waterRef.current) {
      waterRef.current.visible = poolT > 0.01;
      waterRef.current.position.y = THREE.MathUtils.lerp(0.05, 0.21, poolT);
      const mat = waterRef.current.material as THREE.MeshPhysicalMaterial;
      mat.opacity = 0.86 * poolT;
      // Subtle ambient optical shimmer without changing construction progress
      if (poolT > 0.5) {
        mat.roughness = 0.06 + Math.sin(clock.elapsedTime * 1.4) * 0.015;
      }
    }

    if (deckElementsRef.current) {
      deckElementsRef.current.visible = deckT > 0.01;
      deckElementsRef.current.scale.y = Math.max(0.05, deckT);
    }

    if (loungerInstRef.current) {
      loungerInstRef.current.visible = deckT > 0.01;
      loungers.forEach((l, i) => {
        const lt = staggeredProgress(p, 0.66, 0.73, i, loungers.length, 0.5);
        dummy.position.set(l.x, 0.28, l.z);
        dummy.rotation.set(0, Math.abs(l.x) > 6 ? Math.PI / 2 : 0, 0);
        dummy.scale.set(lt, lt, lt);
        dummy.updateMatrix();
        loungerInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      loungerInstRef.current.instanceMatrix.needsUpdate = true;
    }

    if (trunkInstRef.current && canopyInstRef.current) {
      const vis = treeT > 0.01;
      trunkInstRef.current.visible = vis;
      canopyInstRef.current.visible = vis;

      trees.forEach((t, i) => {
        const gt = staggeredProgress(p, 0.65, 0.74, i, trees.length, 0.55);
        const s = t.scale * gt;

        dummy.position.set(t.x, 1.35 * s, t.z);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunkInstRef.current!.setMatrixAt(i, dummy.matrix);

        dummy.position.set(t.x, 3.2 * s, t.z);
        dummy.rotation.set(0, i * 1.1, 0);
        dummy.scale.set(s * 1.15, s * 0.9, s * 1.15);
        dummy.updateMatrix();
        canopyInstRef.current!.setMatrixAt(i, dummy.matrix);
      });
      trunkInstRef.current.instanceMatrix.needsUpdate = true;
      canopyInstRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="scene-landscaping">
      {/* Infinity Pool Water Plane */}
      <mesh ref={waterRef} position={[0, 0.21, 12.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[12.8, 7.4]} />
        <meshPhysicalMaterial
          color="#1f7b84"
          roughness={0.07}
          metalness={0.18}
          reflectivity={0.95}
          transparent
          opacity={0}
        />
      </mesh>

      {/* Pathways, Cabanas & Garden Walkways */}
      <group ref={deckElementsRef}>
        {/* Main arrival stone promenade */}
        <mesh position={[0, 0.04, 21.5]} receiveShadow>
          <boxGeometry args={[4.4, 0.08, 10.5]} />
          <meshStandardMaterial color="#cec5b5" roughness={0.85} />
        </mesh>
        {/* Courtyard connecting walkways */}
        <mesh position={[-9.2, 0.04, 6.2]} receiveShadow>
          <boxGeometry args={[2.2, 0.08, 8.2]} />
          <meshStandardMaterial color="#c8bfb0" roughness={0.85} />
        </mesh>
        <mesh position={[9.2, 0.04, 6.2]} receiveShadow>
          <boxGeometry args={[2.2, 0.08, 8.2]} />
          <meshStandardMaterial color="#c8bfb0" roughness={0.85} />
        </mesh>
        {/* Two Poolside Cabana Pavilions */}
        {([-8.5, 8.5] as const).map((cx, i) => (
          <group key={i} position={[cx, 0.14, 15.8]}>
            <mesh position={[0, 1.3, 0]} castShadow>
              <boxGeometry args={[2.4, 0.14, 2.4]} />
              <meshStandardMaterial color="#f2ece0" roughness={0.75} />
            </mesh>
            <mesh position={[-1.05, 0.65, -1.05]}>
              <cylinderGeometry args={[0.05, 0.05, 1.3, 8]} />
              <meshStandardMaterial color="#7a5638" />
            </mesh>
            <mesh position={[1.05, 0.65, -1.05]}>
              <cylinderGeometry args={[0.05, 0.05, 1.3, 8]} />
              <meshStandardMaterial color="#7a5638" />
            </mesh>
            <mesh position={[-1.05, 0.65, 1.05]}>
              <cylinderGeometry args={[0.05, 0.05, 1.3, 8]} />
              <meshStandardMaterial color="#7a5638" />
            </mesh>
            <mesh position={[1.05, 0.65, 1.05]}>
              <cylinderGeometry args={[0.05, 0.05, 1.3, 8]} />
              <meshStandardMaterial color="#7a5638" />
            </mesh>
          </group>
        ))}
      </group>

      {/* Instanced Poolside Sun Loungers */}
      <instancedMesh ref={loungerInstRef} args={[undefined, undefined, loungers.length]} castShadow>
        <boxGeometry args={[0.85, 0.28, 1.85]} />
        <meshStandardMaterial color="#ece5d6" roughness={0.8} />
      </instancedMesh>

      {/* Instanced Botanical Tree Trunks */}
      <instancedMesh ref={trunkInstRef} args={[undefined, undefined, trees.length]} castShadow>
        <cylinderGeometry args={[0.14, 0.24, 2.7, 8]} />
        <meshStandardMaterial color="#5e432e" roughness={0.9} />
      </instancedMesh>

      {/* Instanced Botanical Canopies */}
      <instancedMesh ref={canopyInstRef} args={[undefined, undefined, trees.length]} castShadow>
        <dodecahedronGeometry args={[1.55, 1]} />
        <meshStandardMaterial color="#254430" roughness={0.88} />
      </instancedMesh>
    </group>
  );
}
