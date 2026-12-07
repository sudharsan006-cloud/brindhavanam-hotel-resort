import { Suspense, useEffect, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ResortModel } from './ResortModel';
import { WebGLFallback } from './WebGLFallback';

interface ResortCanvasProps {
  progressRef: React.MutableRefObject<number>;
  progressPercent: number;
}

function detectWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl2') || canvas.getContext('webgl'))
    );
  } catch {
    return false;
  }
}

export function ResortCanvas({ progressRef, progressPercent }: ResortCanvasProps) {
  const [hasWebGL, setHasWebGL] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    setHasWebGL(detectWebGL());
    const updateSize = () => setIsMobile(window.innerWidth < 768);
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  if (!hasWebGL) {
    return <WebGLFallback progressPercent={progressPercent} />;
  }

  return (
    <div className="relative h-full w-full">
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.25] : [1, 1.75]}
        camera={{ fov: isMobile ? 52 : 42, near: 0.5, far: 180, position: [0, 20, 44] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <Suspense fallback={null}>
          <ResortModel progressRef={progressRef} isMobile={isMobile} />
        </Suspense>
      </Canvas>
    </div>
  );
}
