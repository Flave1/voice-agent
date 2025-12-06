import { useState } from "react";
import VoiceButton, { type VoiceState } from "../VoiceButton";

export default function VoiceButtonExample() {
  const [currentState, setCurrentState] = useState<VoiceState>("idle");
  
  const states: VoiceState[] = ["idle", "recording", "processing", "speaking", "error"];

  const handleClick = () => {
    const currentIndex = states.indexOf(currentState);
    const nextIndex = (currentIndex + 1) % states.length;
    setCurrentState(states[nextIndex]);
  };

  return (
    <div className="flex flex-col items-center gap-8">
      <VoiceButton state={currentState} onClick={handleClick} />
      <p className="text-xs text-muted-foreground">Click to cycle through states</p>
    </div>
  );
}
