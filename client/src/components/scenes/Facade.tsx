import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { segmentEase } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function Facade({ progressRef }: ScenePartProps) {
  const glassGroupRef = useRef<THREE.Group>(null);
  const louverMeshRef = useRef<THREE.InstancedMesh>(null);
  const railingMeshRef = useRef<THREE.InstancedMesh>(null);

  const louverTransforms = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; rotY: number; scaleY: number }> = [];
    // Central atrium vertical teak louvers
    for (let x = -5.6; x <= 5.6; x += 1.4) {
      if (Math.abs(x) < 1.8) continue;
      items.push({ pos: [x, 5.1, 2.05], rotY: 0, scaleY: 8.6 });
    }
    // West wing facade louvers
    for (let i = -4; i <= 4; i++) {
      const localX = i * 1.1;
      const cos = Math.cos(0.14);
      const sin = Math.sin(0.14);
      const wx = -12.6 + localX * cos + 2.85 * sin;
      const wz = -0.8 - localX * sin + 2.85 * cos;
      items.push({ pos: [wx, 4.7, wz], rotY: 0.14, scaleY: 7.8 });
    }
    // East wing facade louvers
    for (let i = -4; i <= 4; i++) {
      const localX = i * 1.1;
      const cos = Math.cos(-0.14);
      const sin = Math.sin(-0.14);
      const ex = 12.6 + localX * cos + 2.85 * sin;
      const ez = -0.8 - localX * sin + 2.85 * cos;
      items.push({ pos: [ex, 4.7, ez], rotY: -0.14, scaleY: 7.8 });
    }
    return items;
  }, []);

  const railingTransforms = useMemo(() => {
    const items: Array<{ pos: [number, number, number]; rotY: number; width: number }> = [
      { pos: [0, 4.2, 3.55], rotY: 0, width: 11.1 },
      { pos: [0, 7.3, 3.55], rotY: 0, width: 11.1 },
      { pos: [-12.4, 3.9, 4.05], rotY: 0.14, width: 9.5 },
      { pos: [-12.4, 6.8, 4.05], rotY: 0.14, width: 9.5 },
      { pos: [12.4, 3.9, 4.05], rotY: -0.14, width: 9.5 },
      { pos: [12.4, 6.8, 4.05], rotY: -0.14, width: 9.5 },
    ];
    return items;
  }, []);

  const dummy = useMemo(() => new THREE.Object3D(), []);

  useLayoutEffect(() => {
    if (louverMeshRef.current) {
      louverTransforms.forEach((item, i) => {
        dummy.position.set(...item.pos);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(1, 0.001, 1);
        dummy.updateMatrix();
        louverMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      louverMeshRef.current.instanceMatrix.needsUpdate = true;
    }
    if (railingMeshRef.current) {
      railingTransforms.forEach((item, i) => {
        dummy.position.set(...item.pos);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(item.width, 1, 1);
        dummy.updateMatrix();
        railingMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      railingMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  }, [dummy, louverTransforms, railingTransforms]);

  useFrame(() => {
    const p = progressRef.current;
    const glassT = segmentEase(p, 0.50, 0.57);
    const woodT = segmentEase(p, 0.53, 0.60);
    const railT = segmentEase(p, 0.56, 0.62);

    if (glassGroupRef.current) {
      glassGroupRef.current.visible = glassT > 0.01;
      glassGroupRef.current.scale.y = Math.max(0.05, glassT);
      glassGroupRef.current.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.MeshPhysicalMaterial;
          mat.opacity = 0.62 * glassT;
        }
      });
    }

    if (louverMeshRef.current) {
      louverMeshRef.current.visible = woodT > 0.01;
      louverTransforms.forEach((item, i) => {
        dummy.position.set(item.pos[0], item.pos[1] - (item.scaleY * (1 - woodT)) / 2, item.pos[2]);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(1, Math.max(0.01, item.scaleY * woodT), 1);
        dummy.updateMatrix();
        louverMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      louverMeshRef.current.instanceMatrix.needsUpdate = true;
    }

    if (railingMeshRef.current) {
      railingMeshRef.current.visible = railT > 0.01;
      railingTransforms.forEach((item, i) => {
        dummy.position.set(item.pos[0], item.pos[1], item.pos[2]);
        dummy.rotation.set(0, item.rotY, 0);
        dummy.scale.set(item.width * railT, Math.max(0.01, railT), 1);
        dummy.updateMatrix();
        railingMeshRef.current!.setMatrixAt(i, dummy.matrix);
      });
      railingMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  return (
    <group name="scene-facade">
      {/* Physically-Based Bronze Architectural Curtain Glazing */}
      <group ref={glassGroupRef}>
        <mesh position={[0, 5.0, 1.9]}>
          <boxGeometry args={[12.4, 8.8, 0.12]} />
          <meshPhysicalMaterial
            color="#354844"
            roughness={0.12}
            metalness={0.25}
            reflectivity={0.9}
            transparent
            opacity={0}
          />
        </mesh>
        <mesh position={[-12.6, 4.7, 2.55]} rotation={[0, 0.14, 0]}>
          <boxGeometry args={[9.8, 8.2, 0.12]} />
          <meshPhysicalMaterial color="#354844" roughness={0.14} metalness={0.25} transparent opacity={0} />
        </mesh>
        <mesh position={[12.6, 4.7, 2.55]} rotation={[0, -0.14, 0]}>
          <boxGeometry args={[9.8, 8.2, 0.12]} />
          <meshPhysicalMaterial color="#354844" roughness={0.14} metalness={0.25} transparent opacity={0} />
        </mesh>
        {/* Clerestory Upper Pavilion Glass */}
        <mesh position={[0, 10.6, 1.35]}>
          <boxGeometry args={[9.8, 0.6, 0.1]} />
          <meshPhysicalMaterial color="#6a7f78" roughness={0.1} metalness={0.2} transparent opacity={0} />
        </mesh>
      </group>

      {/* Instanced Teak Timber Facade Louvers */}
      <instancedMesh
        ref={louverMeshRef}
        args={[undefined, undefined, louverTransforms.length]}
        castShadow
      >
        <boxGeometry args={[0.14, 1, 0.32]} />
        <meshStandardMaterial color="#875c3b" roughness={0.68} metalness={0.05} />
      </instancedMesh>

      {/* Instanced Brushed Champagne-Gold Balcony Railings */}
      <instancedMesh
        ref={railingMeshRef}
        args={[undefined, undefined, railingTransforms.length]}
      >
        <boxGeometry args={[1, 0.92, 0.06]} />
        <meshStandardMaterial color="#c8a464" roughness={0.32} metalness={0.78} />
      </instancedMesh>
    </group>
  );
}
