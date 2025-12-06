import { useState } from "react";
import VoiceSettings, { type VoiceConfig } from "../VoiceSettings";

export default function VoiceSettingsExample() {
  const [config, setConfig] = useState<VoiceConfig>({
    voice: "alloy",
    instructions: "You are a helpful assistant.",
  });

  return (
    <div className="flex flex-col items-center gap-4">
      <VoiceSettings config={config} onConfigChange={setConfig} />
      <div className="text-xs text-muted-foreground">
        <p>Voice: {config.voice}</p>
        <p>Instructions: {config.instructions.substring(0, 30)}...</p>
      </div>
    </div>
  );
}
