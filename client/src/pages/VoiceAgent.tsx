import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Phone, PhoneOff, Trash2 } from "lucide-react";
import ConnectionStatus from "@/components/ConnectionStatus";
import VoiceButton from "@/components/VoiceButton";
import AudioVisualizer from "@/components/AudioVisualizer";
import TranscriptPanel from "@/components/TranscriptPanel";
import ErrorBanner from "@/components/ErrorBanner";
import VoiceSettings, { type VoiceConfig } from "@/components/VoiceSettings";
import { useVoiceAgent } from "@/hooks/useVoiceAgent";

export default function VoiceAgent() {
  const [config, setConfig] = useState<VoiceConfig>({
    voice: "alloy",
    instructions: "You are a helpful, friendly assistant. Keep responses concise and conversational.",
  });
  const [audioData, setAudioData] = useState<number[]>([]);

  const {
    connectionState,
    voiceState,
    messages,
    error,
    connect,
    disconnect,
    toggleRecording,
    clearError,
    clearMessages,
  } = useVoiceAgent({ config });

  const isConnected = connectionState === "connected";
  const isRecordingOrSpeaking = voiceState === "recording" || voiceState === "speaking";

  useEffect(() => {
    if (!isRecordingOrSpeaking) {
      setAudioData([]);
      return;
    }

    const interval = setInterval(() => {
      const newData = Array.from({ length: 12 }, () => Math.random() * 0.7 + 0.3);
      setAudioData(newData);
    }, 100);

    return () => clearInterval(interval);
  }, [isRecordingOrSpeaking]);

  const handleSpaceBar = (e: KeyboardEvent) => {
    if (e.code === "Space" && !e.repeat && isConnected) {
      e.preventDefault();
      toggleRecording();
    }
  };

  useEffect(() => {
    window.addEventListener("keydown", handleSpaceBar);
    return () => window.removeEventListener("keydown", handleSpaceBar);
  }, [isConnected, toggleRecording]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl">
        <div className="p-8 flex flex-col gap-8">
          <div className="flex items-center justify-between gap-4">
            <ConnectionStatus state={connectionState} />
            <div className="flex items-center gap-2">
              <VoiceSettings 
                config={config} 
                onConfigChange={setConfig}
                disabled={isConnected}
              />
              {isConnected ? (
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={disconnect}
                  data-testid="button-disconnect"
                >
                  <PhoneOff className="h-4 w-4 mr-2" />
                  End Session
                </Button>
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={connect}
                  disabled={connectionState === "connecting"}
                  data-testid="button-connect"
                >
                  <Phone className="h-4 w-4 mr-2" />
                  {connectionState === "connecting" ? "Connecting..." : "Start Session"}
                </Button>
              )}
            </div>
          </div>

          {error && (
            <ErrorBanner
              type="error"
              message={error}
              onDismiss={clearError}
            />
          )}

          <div className="flex flex-col items-center gap-6 py-8">
            <VoiceButton
              state={voiceState}
              disabled={!isConnected}
              onClick={toggleRecording}
            />
            
            <AudioVisualizer
              isActive={isRecordingOrSpeaking}
              type={voiceState === "speaking" ? "ai" : "user"}
              audioData={audioData}
            />

            {isConnected && (
              <p className="text-xs text-muted-foreground">
                Press <kbd className="px-1.5 py-0.5 bg-muted rounded text-[10px] font-mono">Space</kbd> to talk
              </p>
            )}
          </div>

          <div className="border-t pt-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <h3 className="text-sm font-medium text-muted-foreground">
                Conversation Transcript
              </h3>
              {messages.length > 0 && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearMessages}
                  data-testid="button-clear-messages"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Clear
                </Button>
              )}
            </div>
            <TranscriptPanel messages={messages} />
          </div>
        </div>
      </Card>
    </div>
  );
}
