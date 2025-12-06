import { cn } from "@/lib/utils";
import { Mic, MicOff, Loader2, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export type VoiceState = "idle" | "recording" | "processing" | "speaking" | "error";

interface VoiceButtonProps {
  state: VoiceState;
  disabled?: boolean;
  onClick?: () => void;
}

export default function VoiceButton({ 
  state, 
  disabled = false,
  onClick 
}: VoiceButtonProps) {
  const stateConfig = {
    idle: {
      icon: Mic,
      label: "Click to speak",
      ringColor: "",
      iconColor: "text-muted-foreground",
      bgVariant: "secondary" as const,
    },
    recording: {
      icon: MicOff,
      label: "Listening...",
      ringColor: "ring-primary",
      iconColor: "text-primary-foreground",
      bgVariant: "default" as const,
    },
    processing: {
      icon: Loader2,
      label: "Processing...",
      ringColor: "ring-status-away",
      iconColor: "text-foreground",
      bgVariant: "secondary" as const,
    },
    speaking: {
      icon: Volume2,
      label: "AI Speaking...",
      ringColor: "ring-status-online",
      iconColor: "text-foreground",
      bgVariant: "secondary" as const,
    },
    error: {
      icon: MicOff,
      label: "Error - Click to retry",
      ringColor: "ring-destructive",
      iconColor: "text-destructive",
      bgVariant: "secondary" as const,
    },
  };

  const config = stateConfig[state];
  const Icon = config.icon;
  const isRecording = state === "recording";
  const isProcessing = state === "processing";

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        {isRecording && (
          <>
            <span className="absolute inset-0 rounded-full bg-primary/20 animate-pulse-ring" />
            <span className="absolute inset-0 rounded-full bg-primary/10 animate-pulse-ring [animation-delay:0.5s]" />
          </>
        )}
        <Button
          size="icon"
          variant={config.bgVariant}
          disabled={disabled}
          onClick={onClick}
          className={cn(
            "h-28 w-28 rounded-full transition-all duration-200",
            config.ringColor && `ring-4 ${config.ringColor}`,
            isRecording && "bg-primary scale-105",
            "active:scale-95"
          )}
          data-testid="button-voice"
        >
          <Icon 
            className={cn(
              "h-10 w-10 transition-colors",
              config.iconColor,
              isProcessing && "animate-spin"
            )} 
          />
        </Button>
      </div>
      <span 
        className="text-sm font-medium text-muted-foreground"
        data-testid="text-voice-state"
      >
        {config.label}
      </span>
    </div>
  );
}
