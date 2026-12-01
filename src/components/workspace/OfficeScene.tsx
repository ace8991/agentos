import { Component, Suspense, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { MathUtils, SRGBColorSpace, type Mesh } from 'three';
import officeImage from '@/assets/agent-workspace.png';

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

function OfficeArtwork({ animated, onReady }: { animated: boolean; onReady: () => void }) {
  const texture = useTexture(officeImage);
  const mesh = useRef<Mesh>(null);
  const { viewport } = useThree();
  const width = Math.min(viewport.width, viewport.height * 4 / 3);
  useEffect(() => { texture.colorSpace = SRGBColorSpace; }, [texture]);
  const drawn = useRef(false);
  useFrame(({ pointer, clock }, delta) => {
    if (!mesh.current) return;
    const factor = 1 - Math.exp(-4 * Math.min(delta, 0.05));
    mesh.current.rotation.y = MathUtils.lerp(mesh.current.rotation.y, animated ? pointer.x * 0.035 : 0, factor);
    mesh.current.rotation.x = MathUtils.lerp(mesh.current.rotation.x, animated ? -pointer.y * 0.025 : 0, factor);
    mesh.current.position.y = animated ? Math.sin(clock.elapsedTime * 0.7) * 0.012 : 0;
    if (!drawn.current) { drawn.current = true; onReady(); }
  });
  return <mesh ref={mesh}><planeGeometry args={[width, width * 0.75]} /><meshBasicMaterial map={texture} toneMapped={false} /></mesh>;
}

export default function OfficeScene({ animated }: { animated: boolean }) {
  const [ready, setReady] = useState(false);
  return <div className="office-render" data-scene-ready={ready || undefined}>
    <img src={officeImage} alt="Espace de travail isométrique de six agents, avec bureaux vitrés et écrans lumineux" className="office-fallback" />
    <SceneBoundary><Canvas camera={{ position: [0, 0, 5], fov: 42 }} dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }}>
      <Suspense fallback={null}><OfficeArtwork animated={animated} onReady={() => setReady(true)} /></Suspense>
    </Canvas></SceneBoundary>
  </div>;
}