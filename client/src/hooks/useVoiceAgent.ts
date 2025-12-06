import { useState, useCallback, useRef, useEffect } from "react";
import type { Message } from "@/components/TranscriptMessage";
import type { VoiceConfig } from "@/components/VoiceSettings";
import type { ConnectionState } from "@/components/ConnectionStatus";
import type { VoiceState } from "@/components/VoiceButton";

interface UseVoiceAgentOptions {
  config: VoiceConfig;
  onError?: (error: string) => void;
}

interface UseVoiceAgentReturn {
  connectionState: ConnectionState;
  voiceState: VoiceState;
  messages: Message[];
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
  toggleRecording: () => void;
  clearError: () => void;
  clearMessages: () => void;
}

export function useVoiceAgent({ 
  config, 
  onError 
}: UseVoiceAgentOptions): UseVoiceAgentReturn {
  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected");
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const playbackQueueRef = useRef<ArrayBuffer[]>([]);
  const isPlayingRef = useRef(false);

  const clearError = useCallback(() => setError(null), []);
  const clearMessages = useCallback(() => setMessages([]), []);

  const addMessage = useCallback((role: "user" | "assistant", content: string) => {
    const newMessage: Message = {
      id: crypto.randomUUID(),
      role,
      content,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, newMessage]);
  }, []);

  const handleError = useCallback((message: string) => {
    setError(message);
    setVoiceState("error");
    onError?.(message);
  }, [onError]);

  const stopMediaStream = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, []);

  const connect = useCallback(async () => {
    if (connectionState === "connected" || connectionState === "connecting") {
      return;
    }

    setConnectionState("connecting");
    setError(null);

    try {
      const response = await fetch("/api/realtime/token");
      if (!response.ok) {
        throw new Error("Failed to get session token");
      }
      const { token, url } = await response.json();

      const ws = new WebSocket(url, []);
      wsRef.current = ws;

      ws.onopen = () => {
        setConnectionState("connected");
        setVoiceState("idle");
        
        ws.send(JSON.stringify({
          type: "session.update",
          session: {
            type: "realtime",
            instructions: config.instructions,
            voice: config.voice,
            input_audio_format: "pcm16",
            output_audio_format: "pcm16",
            turn_detection: {
              type: "server_vad",
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 500,
            },
          },
        }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          switch (data.type) {
            case "session.created":
            case "session.updated":
              console.log("Session ready:", data.type);
              break;
              
            case "input_audio_buffer.speech_started":
              setVoiceState("recording");
              break;
              
            case "input_audio_buffer.speech_stopped":
              setVoiceState("processing");
              break;
              
            case "response.audio.delta":
            case "response.output_audio.delta":
              setVoiceState("speaking");
              if (data.delta) {
                const audioData = base64ToArrayBuffer(data.delta);
                playbackQueueRef.current.push(audioData);
                playAudioQueue();
              }
              break;
              
            case "response.audio.done":
            case "response.output_audio.done":
              setVoiceState("idle");
              break;
              
            case "response.text.delta":
            case "response.output_text.delta":
              break;
              
            case "response.text.done":
            case "response.output_text.done":
              if (data.text) {
                addMessage("assistant", data.text);
              }
              break;
              
            case "conversation.item.input_audio_transcription.completed":
              if (data.transcript) {
                addMessage("user", data.transcript);
              }
              break;
              
            case "error":
              handleError(data.error?.message || "An error occurred");
              break;
          }
        } catch (e) {
          console.error("Failed to parse WebSocket message:", e);
        }
      };

      ws.onerror = () => {
        handleError("WebSocket connection error");
        setConnectionState("disconnected");
      };

      ws.onclose = () => {
        setConnectionState("disconnected");
        setVoiceState("idle");
        stopMediaStream();
      };

    } catch (err) {
      handleError(err instanceof Error ? err.message : "Failed to connect");
      setConnectionState("disconnected");
    }
  }, [connectionState, config, addMessage, handleError, stopMediaStream]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    stopMediaStream();
    setConnectionState("disconnected");
    setVoiceState("idle");
    playbackQueueRef.current = [];
  }, [stopMediaStream]);

  const startRecording = useCallback(async () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      handleError("Not connected to server");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate: 24000,
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
        },
      });
      mediaStreamRef.current = stream;

      const audioContext = new AudioContext({ sampleRate: 24000 });
      audioContextRef.current = audioContext;
      
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = float32ToPcm16(inputData);
          const base64 = arrayBufferToBase64(pcm16.buffer);
          
          wsRef.current.send(JSON.stringify({
            type: "input_audio_buffer.append",
            audio: base64,
          }));
        }
      };

      source.connect(processor);
      processor.connect(audioContext.destination);
      
      setVoiceState("recording");
    } catch (err) {
      if (err instanceof Error && err.name === "NotAllowedError") {
        handleError("Microphone access denied. Please enable permissions.");
      } else {
        handleError("Failed to access microphone");
      }
    }
  }, [handleError]);

  const stopRecording = useCallback(() => {
    stopMediaStream();
    
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "input_audio_buffer.commit",
      }));
    }
    
    setVoiceState("processing");
  }, [stopMediaStream]);

  const toggleRecording = useCallback(() => {
    if (voiceState === "recording") {
      stopRecording();
    } else if (voiceState === "idle" || voiceState === "error") {
      startRecording();
    } else if (voiceState === "speaking") {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({
          type: "response.cancel",
        }));
      }
      playbackQueueRef.current = [];
      setVoiceState("idle");
      startRecording();
    }
  }, [voiceState, startRecording, stopRecording]);

  const playAudioQueue = useCallback(async () => {
    if (isPlayingRef.current || playbackQueueRef.current.length === 0) {
      return;
    }
    
    isPlayingRef.current = true;
    
    const audioContext = new AudioContext({ sampleRate: 24000 });
    
    while (playbackQueueRef.current.length > 0) {
      const audioData = playbackQueueRef.current.shift();
      if (!audioData) continue;
      
      try {
        const pcm16 = new Int16Array(audioData);
        const float32 = new Float32Array(pcm16.length);
        for (let i = 0; i < pcm16.length; i++) {
          float32[i] = pcm16[i] / 32768;
        }
        
        const buffer = audioContext.createBuffer(1, float32.length, 24000);
        buffer.getChannelData(0).set(float32);
        
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        source.start();
        
        await new Promise((resolve) => {
          source.onended = resolve;
        });
      } catch (e) {
        console.error("Audio playback error:", e);
      }
    }
    
    await audioContext.close();
    isPlayingRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      disconnect();
    };
  }, [disconnect]);

  return {
    connectionState,
    voiceState,
    messages,
    error,
    connect,
    disconnect,
    toggleRecording,
    clearError,
    clearMessages,
  };
}

function float32ToPcm16(float32: Float32Array): Int16Array {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    pcm16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return pcm16;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
