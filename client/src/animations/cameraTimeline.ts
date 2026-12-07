import * as THREE from 'three';
import { clamp01 } from './constructionTimeline';

export interface CameraKeyframe {
  t: number;
  position: [number, number, number];
  target: [number, number, number];
}

// Smooth choreographed architectural camera path keeping the resort centered & framed
const DESKTOP_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, position: [0, 20, 44], target: [0, 0, 0] },         // 1. Wide establishing empty land
  { t: 0.12, position: [14, 18, 34], target: [0, 0.5, 0] },     // 2. Elevated blueprint axonometric
  { t: 0.22, position: [18, 9.5, 25], target: [0, 1.2, 0] },    // 3. Closer foundation inspection
  { t: 0.34, position: [22, 11.5, 22], target: [0, 3.4, 0] },   // 4. Medium structural perspective
  { t: 0.46, position: [-18, 10.5, 24], target: [0, 3.8, 0] },  // 5. Slow orbital sweep to west/front
  { t: 0.58, position: [-9, 6.8, 19], target: [0, 3.8, 1.5] },  // 6. Close-up facade & glass louvers
  { t: 0.70, position: [16, 11.0, 26], target: [0, 2.2, 4] },   // 7. Pool & garden experience framing
  { t: 0.82, position: [12, 8.8, 28], target: [0, 3.2, 2] },    // 8. Golden hour lighting reveal
  { t: 0.91, position: [0, 7.6, 29], target: [0, 3.2, 0] },     // 9. Hero symmetrical completed resort
  { t: 1.0, position: [0, 3.4, 12.2], target: [0, 2.9, -2] },   // 10. Approach toward main entrance
];

const MOBILE_KEYFRAMES: CameraKeyframe[] = [
  { t: 0.0, position: [0, 23, 52], target: [0, 0, 0] },
  { t: 0.16, position: [12, 19, 40], target: [0, 0.5, 0] },
  { t: 0.36, position: [18, 13, 31], target: [0, 3.2, 0] },
  { t: 0.58, position: [-12, 9.5, 28], target: [0, 3.5, 0] },
  { t: 0.78, position: [8, 10.5, 34], target: [0, 2.6, 2] },
  { t: 0.91, position: [0, 9.2, 36], target: [0, 3.2, 0] },
  { t: 1.0, position: [0, 4.0, 15.5], target: [0, 2.9, -2] },
];

const _posA = new THREE.Vector3();
const _posB = new THREE.Vector3();
const _tgtA = new THREE.Vector3();
const _tgtB = new THREE.Vector3();

export function sampleCameraPose(
  progress: number,
  isMobile: boolean,
  outPosition: THREE.Vector3,
  outTarget: THREE.Vector3
): void {
  const frames = isMobile ? MOBILE_KEYFRAMES : DESKTOP_KEYFRAMES;
  const p = clamp01(progress);

  let idx = 0;
  while (idx < frames.length - 2 && p > frames[idx + 1].t) {
    idx++;
  }

  const f0 = frames[idx];
  const f1 = frames[idx + 1];
  const span = Math.max(0.0001, f1.t - f0.t);
  const localT = clamp01((p - f0.t) / span);
  // Smooth Hermite ease between keyframes
  const eased = localT * localT * (3 - 2 * localT);

  _posA.set(...f0.position);
  _posB.set(...f1.position);
  _tgtA.set(...f0.target);
  _tgtB.set(...f1.target);

  outPosition.lerpVectors(_posA, _posB, eased);
  outTarget.lerpVectors(_tgtA, _tgtB, eased);
}
