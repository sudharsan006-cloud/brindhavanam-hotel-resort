import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { segmentEase } from '../../animations/constructionTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

function makeRectLine(
  w: number,
  d: number,
  color: string,
  pos: [number, number, number],
  rotY = 0
): THREE.Line {
  const hw = w / 2;
  const hd = d / 2;
  const y = 0.06;
  const geo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-hw, y, -hd),
    new THREE.Vector3(hw, y, -hd),
    new THREE.Vector3(hw, y, hd),
    new THREE.Vector3(-hw, y, hd),
    new THREE.Vector3(-hw, y, -hd),
  ]);
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
  const line = new THREE.Line(geo, mat);
  line.position.set(...pos);
  line.rotation.y = rotY;
  return line;
}

export function Blueprint({ progressRef }: ScenePartProps) {
  const groupRef = useRef<THREE.Group>(null);
  const gridRef = useRef<THREE.Group>(null);

  const outlines = useMemo(() => {
    return [
      makeRectLine(13.6, 8.6, '#dfc38c', [0, 0, -2]),
      makeRectLine(10.4, 7.2, '#dfc38c', [-12.6, 0, -0.8], 0.14),
      makeRectLine(10.4, 7.2, '#dfc38c', [12.6, 0, -0.8], -0.14),
      makeRectLine(6.2, 4.4, '#c8a464', [0, 0, 4.2]),
      makeRectLine(13.2, 7.8, '#67b8c9', [0, 0, 12.2]),
      makeRectLine(4.6, 4.6, '#c8a464', [-12.5, 0, 9.8]),
      makeRectLine(4.6, 4.6, '#c8a464', [12.5, 0, 9.8]),
    ];
  }, []);

  const gridLines = useMemo(() => {
    const lines: THREE.Line[] = [];
    for (let x = -22; x <= 22; x += 4) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(x, 0.04, -14),
        new THREE.Vector3(x, 0.04, 22),
      ]);
      lines.push(
        new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#c8a464', transparent: true, opacity: 0 }))
      );
    }
    for (let z = -14; z <= 22; z += 4) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(-22, 0.04, z),
        new THREE.Vector3(22, 0.04, z),
      ]);
      lines.push(
        new THREE.Line(geo, new THREE.LineBasicMaterial({ color: '#c8a464', transparent: true, opacity: 0 }))
      );
    }
    return lines;
  }, []);

  useFrame(() => {
    const p = progressRef.current;
    const appear = segmentEase(p, 0.06, 0.16);
    const fadeOut = 1 - segmentEase(p, 0.56, 0.72) * 0.85;
    const opacity = appear * fadeOut;

    if (groupRef.current) {
      groupRef.current.visible = opacity > 0.01;
      groupRef.current.scale.setScalar(0.92 + 0.08 * appear);
      outlines.forEach((line) => {
        (line.material as THREE.LineBasicMaterial).opacity = opacity * 0.88;
      });
    }
    if (gridRef.current) {
      gridRef.current.visible = opacity > 0.01;
      gridLines.forEach((line) => {
        (line.material as THREE.LineBasicMaterial).opacity = opacity * 0.2;
      });
    }
  });

  return (
    <group name="scene-blueprint">
      <group ref={gridRef}>
        {gridLines.map((lineObj, i) => (
          <primitive key={i} object={lineObj} />
        ))}
      </group>

      <group ref={groupRef}>
        {outlines.map((lineObj, i) => (
          <primitive key={i} object={lineObj} />
        ))}
      </group>
    </group>
  );
}
