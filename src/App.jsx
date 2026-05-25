import { useRef } from 'react';
import { usePetals } from './usePetals';
import './App.css';

export default function App() {
  const backRef = useRef(null);
  const frontRef = useRef(null);
  usePetals(backRef, frontRef);

  return (
    <div className="scene-container">
      <canvas ref={backRef} id="three-back" />
      <img src="/ref.webp" alt="Character" className="character" />
      <canvas ref={frontRef} id="three-front" />
      {/* <img src="/logo.png" alt="Expedition 33" className="logo" /> */}
      <div className="vignette" />
    </div>
  );
}
