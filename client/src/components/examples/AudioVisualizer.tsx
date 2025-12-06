import { useState, useEffect } from "react";
import AudioVisualizer from "../AudioVisualizer";

export default function AudioVisualizerExample() {
  const [isActive, setIsActive] = useState(true);
  const [audioData, setAudioData] = useState<number[]>([]);

  useEffect(() => {
    if (!isActive) return;
    
    const interval = setInterval(() => {
      const newData = Array.from({ length: 12 }, () => Math.random() * 0.7 + 0.3);
      setAudioData(newData);
    }, 100);

    return () => clearInterval(interval);
  }, [isActive]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs text-muted-foreground">User Audio</span>
        <AudioVisualizer isActive={isActive} type="user" audioData={audioData} />
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="text-xs text-muted-foreground">AI Audio</span>
        <AudioVisualizer isActive={isActive} type="ai" audioData={audioData} />
      </div>
      <button 
        className="text-sm text-primary underline"
        onClick={() => setIsActive(!isActive)}
      >
        Toggle Active: {isActive ? "ON" : "OFF"}
      </button>
    </div>
  );
}
