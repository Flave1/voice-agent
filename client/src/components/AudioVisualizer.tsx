import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

interface AudioVisualizerProps {
  isActive: boolean;
  type: "user" | "ai";
  audioData?: number[];
}

export default function AudioVisualizer({ 
  isActive, 
  type,
  audioData = []
}: AudioVisualizerProps) {
  const barCount = 12;
  const defaultData = Array(barCount).fill(0.3);
  const data = audioData.length > 0 ? audioData : defaultData;

  const color = type === "user" ? "bg-primary" : "bg-status-online";

  return (
    <div 
      className="flex items-center justify-center gap-1 h-12"
      data-testid={`visualizer-${type}`}
    >
      {Array.from({ length: barCount }).map((_, i) => {
        const height = isActive 
          ? Math.max(0.2, (data[i % data.length] || 0.3))
          : 0.1;
        
        return (
          <div
            key={i}
            className={cn(
              "w-1 rounded-full transition-all duration-100",
              color,
              isActive ? "opacity-100" : "opacity-30"
            )}
            style={{
              height: `${height * 100}%`,
              animationDelay: isActive ? `${i * 50}ms` : "0ms",
            }}
          />
        );
      })}
    </div>
  );
}
