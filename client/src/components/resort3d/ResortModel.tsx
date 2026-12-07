import { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sampleCameraPose } from '../../animations/cameraTimeline';
import { EmptyLand } from '../scenes/EmptyLand';
import { Blueprint } from '../scenes/Blueprint';
import { Foundation } from '../scenes/Foundation';
import { StructuralFrame } from '../scenes/StructuralFrame';
import { BuildingConstruction } from '../scenes/BuildingConstruction';
import { Facade } from '../scenes/Facade';
import { Landscaping } from '../scenes/Landscaping';
import { Lighting } from '../scenes/Lighting';
import { CompletedResort } from '../scenes/CompletedResort';

interface ResortModelProps {
  progressRef: React.MutableRefObject<number>;
  isMobile: boolean;
}

const _camPos = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _smoothTarget = new THREE.Vector3(0, 0, 0);

export function ResortModel({ progressRef, isMobile }: ResortModelProps) {
  const { camera } = useThree();
  const initializedRef = useRef(false);

  useFrame((_, delta) => {
    const p = progressRef.current;
    sampleCameraPose(p, isMobile, _camPos, _camTarget);

    if (!initializedRef.current) {
      camera.position.copy(_camPos);
      _smoothTarget.copy(_camTarget);
      camera.lookAt(_smoothTarget);
      initializedRef.current = true;
      return;
    }

    const damping = 1 - Math.exp(-8 * Math.min(delta, 0.05));
    camera.position.lerp(_camPos, damping);
    _smoothTarget.lerp(_camTarget, damping);
    camera.lookAt(_smoothTarget);
  });

  return (
    <group name="brindhavanam-resort-root">
      <fogExp2 attach="fog" args={['#090d0b', 0.011]} />
      <Lighting progressRef={progressRef} />
      <EmptyLand progressRef={progressRef} />
      <Blueprint progressRef={progressRef} />
      <Foundation progressRef={progressRef} />
      <StructuralFrame progressRef={progressRef} />
      <BuildingConstruction progressRef={progressRef} />
      <Facade progressRef={progressRef} />
      <Landscaping progressRef={progressRef} />
      <CompletedResort progressRef={progressRef} />
    </group>
  );
}
