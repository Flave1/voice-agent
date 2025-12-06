import { cn } from "@/lib/utils";

export type ConnectionState = "disconnected" | "connecting" | "connected";

interface ConnectionStatusProps {
  state: ConnectionState;
  model?: string;
}

export default function ConnectionStatus({ 
  state, 
  model = "gpt-realtime" 
}: ConnectionStatusProps) {
  const statusConfig = {
    disconnected: {
      label: "Disconnected",
      dotColor: "bg-status-offline",
      pulse: false,
    },
    connecting: {
      label: "Connecting...",
      dotColor: "bg-status-away",
      pulse: true,
    },
    connected: {
      label: "Connected",
      dotColor: "bg-status-online",
      pulse: true,
    },
  };

  const config = statusConfig[state];

  return (
    <div 
      className="flex items-center gap-2 text-sm text-muted-foreground"
      data-testid="status-connection"
    >
      <div className="relative flex items-center justify-center">
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            config.dotColor
          )}
        />
        {config.pulse && (
          <span
            className={cn(
              "absolute h-2 w-2 rounded-full animate-ping",
              config.dotColor,
              "opacity-75"
            )}
          />
        )}
      </div>
      <span className="font-medium" data-testid="text-connection-state">
        {config.label}
      </span>
      {state === "connected" && (
        <>
          <span className="text-muted-foreground/50">|</span>
          <span className="text-xs font-mono" data-testid="text-model-name">
            {model}
          </span>
        </>
      )}
    </div>
  );
}
