import * as THREE from 'three';
import { clamp01, segmentEase } from './constructionTimeline';

export interface LightingState {
  skyColor: THREE.Color;
  fogColor: THREE.Color;
  ambientColor: THREE.Color;
  ambientIntensity: number;
  sunPosition: [number, number, number];
  sunColor: THREE.Color;
  sunIntensity: number;
  interiorGlow: number;
  exteriorGlow: number;
  poolGlow: number;
  horizonGlow: number;
}

const DARK_SKY = new THREE.Color('#090d0b');
const BLUEPRINT_SKY = new THREE.Color('#0d1613');
const TWILIGHT_SKY = new THREE.Color('#1a2824');
const GOLDEN_SKY = new THREE.Color('#2c241d');

const COOL_SUN = new THREE.Color('#c8d8e4');
const DAY_SUN = new THREE.Color('#fff1dc');
const GOLDEN_SUN = new THREE.Color('#ffb870');

const COOL_AMBIENT = new THREE.Color('#6a7f78');
const WARM_AMBIENT = new THREE.Color('#f0cfa0');

export function computeLightingState(progress: number, target: LightingState): LightingState {
  const p = clamp01(progress);

  const dayT = segmentEase(p, 0.25, 0.65);
  const goldenT = segmentEase(p, 0.72, 0.90);

  // Sky & Fog progression: Dark obsidian -> Architectural slate -> Golden twilight
  target.skyColor.copy(DARK_SKY);
  if (p < 0.25) {
    target.skyColor.lerp(BLUEPRINT_SKY, segmentEase(p, 0.05, 0.25));
  } else if (p < 0.72) {
    target.skyColor.copy(BLUEPRINT_SKY).lerp(TWILIGHT_SKY, dayT);
  } else {
    target.skyColor.copy(TWILIGHT_SKY).lerp(GOLDEN_SKY, goldenT);
  }
  target.fogColor.copy(target.skyColor);

  // Ambient light
  target.ambientColor.copy(COOL_AMBIENT).lerp(WARM_AMBIENT, goldenT);
  target.ambientIntensity = 0.28 + dayT * 0.35 + goldenT * 0.12;

  // Sun angle & warmth
  const sunX = THREE.MathUtils.lerp(18, -26, segmentEase(p, 0.2, 0.95));
  const sunY = THREE.MathUtils.lerp(24, 9.5, goldenT);
  const sunZ = THREE.MathUtils.lerp(20, 16, goldenT);
  target.sunPosition = [sunX, sunY, sunZ];

  target.sunColor.copy(COOL_SUN).lerp(DAY_SUN, dayT).lerp(GOLDEN_SUN, goldenT);
  target.sunIntensity = 0.65 + dayT * 1.1 + goldenT * 0.85;

  // Scene 8 practical lights turn on
  target.interiorGlow = segmentEase(p, 0.74, 0.85);
  target.exteriorGlow = segmentEase(p, 0.76, 0.87);
  target.poolGlow = segmentEase(p, 0.73, 0.84);
  target.horizonGlow = goldenT;

  return target;
}
