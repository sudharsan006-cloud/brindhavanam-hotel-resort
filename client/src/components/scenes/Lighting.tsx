import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { computeLightingState, type LightingState } from '../../animations/lightingTimeline';

interface ScenePartProps {
  progressRef: React.MutableRefObject<number>;
}

export function Lighting({ progressRef }: ScenePartProps) {
  const ambientRef = useRef<THREE.AmbientLight>(null);
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const lobbyLightRef = useRef<THREE.PointLight>(null);
  const poolLightRef = useRef<THREE.PointLight>(null);
  const interiorGlowGroupRef = useRef<THREE.Group>(null);
  const bollardGroupRef = useRef<THREE.Group>(null);

  const lightingState = useMemo<LightingState>(
    () => ({
      skyColor: new THREE.Color('#090d0b'),
      fogColor: new THREE.Color('#090d0b'),
      ambientColor: new THREE.Color('#6a7f78'),
      ambientIntensity: 0.3,
      sunPosition: [18, 24, 20],
      sunColor: new THREE.Color('#c8d8e4'),
      sunIntensity: 0.7,
      interiorGlow: 0,
      exteriorGlow: 0,
      poolGlow: 0,
      horizonGlow: 0,
    }),
    []
  );

  const bollardPositions = useMemo<[number, number, number][]>(
    () => [
      [-2.4, 0.42, 18.2],
      [2.4, 0.42, 18.2],
      [-2.4, 0.42, 22.0],
      [2.4, 0.42, 22.0],
      [-6.8, 0.42, 8.6],
      [6.8, 0.42, 8.6],
    ],
    []
  );

  useFrame(({ scene }) => {
    const p = progressRef.current;
    const state = computeLightingState(p, lightingState);

    scene.background = state.skyColor;
    if (scene.fog && scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(state.fogColor);
      scene.fog.density = 0.011 - state.horizonGlow * 0.003;
    }

    if (ambientRef.current) {
      ambientRef.current.color.copy(state.ambientColor);
      ambientRef.current.intensity = state.ambientIntensity;
    }

    if (sunRef.current) {
      sunRef.current.position.set(...state.sunPosition);
      sunRef.current.color.copy(state.sunColor);
      sunRef.current.intensity = state.sunIntensity;
    }

    if (lobbyLightRef.current) {
      lobbyLightRef.current.intensity = state.exteriorGlow * 14;
    }

    if (poolLightRef.current) {
      poolLightRef.current.intensity = state.poolGlow * 10;
    }

    if (interiorGlowGroupRef.current) {
      interiorGlowGroupRef.current.visible = state.interiorGlow > 0.02;
      interiorGlowGroupRef.current.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = state.interiorGlow * 1.9;
          mat.opacity = state.interiorGlow * 0.9;
        }
      });
    }

    if (bollardGroupRef.current) {
      bollardGroupRef.current.visible = state.exteriorGlow > 0.02;
      bollardGroupRef.current.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mat = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = state.exteriorGlow * 2.2;
        }
      });
    }
  });

  return (
    <group name="scene-lighting">
      <ambientLight ref={ambientRef} intensity={0.3} />
      <directionalLight
        ref={sunRef}
        position={[18, 24, 20]}
        intensity={0.8}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={2}
        shadow-camera-far={85}
        shadow-camera-left={-28}
        shadow-camera-right={28}
        shadow-camera-top={24}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0005}
      />
      <hemisphereLight args={['#a9c3b8', '#161b17', 0.28]} />

      {/* Warm Porte-Cochère Chandelier Point Light */}
      <pointLight ref={lobbyLightRef} position={[0, 4.9, 4.2]} color="#ffcb85" intensity={0} distance={18} decay={1.6} />

      {/* Infinity Pool Underwater Glow */}
      <pointLight ref={poolLightRef} position={[0, 1.0, 12.2]} color="#5ce1e6" intensity={0} distance={16} decay={1.6} />

      {/* Warm Interior Suite Lighting Planes */}
      <group ref={interiorGlowGroupRef}>
        <mesh position={[0, 2.2, 1.5]}>
          <boxGeometry args={[10.5, 2.3, 0.2]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb963" emissiveIntensity={0} transparent opacity={0} />
        </mesh>
        <mesh position={[0, 5.1, 1.5]}>
          <boxGeometry args={[10.5, 2.1, 0.2]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb963" emissiveIntensity={0} transparent opacity={0} />
        </mesh>
        <mesh position={[-12.6, 2.0, 2.2]} rotation={[0, 0.14, 0]}>
          <boxGeometry args={[8.4, 2.0, 0.2]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb963" emissiveIntensity={0} transparent opacity={0} />
        </mesh>
        <mesh position={[-12.6, 4.8, 2.2]} rotation={[0, 0.14, 0]}>
          <boxGeometry args={[8.4, 2.0, 0.2]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb963" emissiveIntensity={0} transparent opacity={0} />
        </mesh>
        <mesh position={[12.6, 2.0, 2.2]} rotation={[0, -0.14, 0]}>
          <boxGeometry args={[8.4, 2.0, 0.2]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb963" emissiveIntensity={0} transparent opacity={0} />
        </mesh>
        <mesh position={[12.6, 4.8, 2.2]} rotation={[0, -0.14, 0]}>
          <boxGeometry args={[8.4, 2.0, 0.2]} />
          <meshStandardMaterial color="#ffd59a" emissive="#ffb963" emissiveIntensity={0} transparent opacity={0} />
        </mesh>
      </group>

      {/* Architectural Pathway Bollard Lights */}
      <group ref={bollardGroupRef}>
        {bollardPositions.map((pos, i) => (
          <mesh key={i} position={pos}>
            <cylinderGeometry args={[0.09, 0.11, 0.72, 10]} />
            <meshStandardMaterial color="#2a2f2b" emissive="#ffcb7a" emissiveIntensity={0} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
