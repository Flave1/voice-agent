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

const TARGET_SAMPLE_RATE = 24000;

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
  const workletNodeRef = useRef<AudioWorkletNode | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const playbackQueueRef = useRef<ArrayBuffer[]>([]);
  const isPlayingRef = useRef(false);
  const configRef = useRef(config);

  useEffect(() => {
    configRef.current = config;
  }, [config]);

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
    if (workletNodeRef.current) {
      workletNodeRef.current.disconnect();
      workletNodeRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    playbackQueueRef.current = [];
    isPlayingRef.current = false;
    if (playbackContextRef.current && playbackContextRef.current.state !== "closed") {
      playbackContextRef.current.close();
      playbackContextRef.current = null;
    }
  }, []);

  const resampleAudio = useCallback((inputData: Float32Array, inputSampleRate: number): Int16Array => {
    const ratio = inputSampleRate / TARGET_SAMPLE_RATE;
    const outputLength = Math.floor(inputData.length / ratio);
    const output = new Int16Array(outputLength);
    
    for (let i = 0; i < outputLength; i++) {
      const inputIndex = i * ratio;
      const lowerIndex = Math.floor(inputIndex);
      const upperIndex = Math.min(lowerIndex + 1, inputData.length - 1);
      const fraction = inputIndex - lowerIndex;
      
      const interpolated = inputData[lowerIndex] * (1 - fraction) + inputData[upperIndex] * fraction;
      const clamped = Math.max(-1, Math.min(1, interpolated));
      output[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
    }
    
    return output;
  }, []);

  const playAudioQueue = useCallback(async () => {
    if (isPlayingRef.current || playbackQueueRef.current.length === 0) {
      return;
    }
    
    isPlayingRef.current = true;
    
    if (!playbackContextRef.current || playbackContextRef.current.state === "closed") {
      playbackContextRef.current = new AudioContext({ sampleRate: TARGET_SAMPLE_RATE });
    }
    
    const audioContext = playbackContextRef.current;
    
    while (playbackQueueRef.current.length > 0 && isPlayingRef.current) {
      const audioData = playbackQueueRef.current.shift();
      if (!audioData) continue;
      
      try {
        const pcm16 = new Int16Array(audioData);
        const float32 = new Float32Array(pcm16.length);
        for (let i = 0; i < pcm16.length; i++) {
          float32[i] = pcm16[i] / 32768;
        }
        
        const buffer = audioContext.createBuffer(1, float32.length, TARGET_SAMPLE_RATE);
        buffer.getChannelData(0).set(float32);
        
        const source = audioContext.createBufferSource();
        source.buffer = buffer;
        source.connect(audioContext.destination);
        source.start();
        
        await new Promise<void>((resolve) => {
          source.onended = () => resolve();
        });
      } catch (e) {
        console.error("Audio playback error:", e);
      }
    }
    
    isPlayingRef.current = false;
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
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to get session token");
      }
      const { url } = await response.json();

      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = url.replace(/^wss?:/, wsProtocol);
      
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = async () => {
        setConnectionState("connected");
        setVoiceState("idle");
        
        ws.send(JSON.stringify({
          type: "session.update",
          session: {
            instructions: configRef.current.instructions,
            voice: configRef.current.voice,
            input_audio_format: "pcm16",
            output_audio_format: "pcm16",
            input_audio_transcription: {
              model: "whisper-1",
            },
            turn_detection: {
              type: "server_vad",
              threshold: 0.5,
              prefix_padding_ms: 300,
              silence_duration_ms: 500,
            },
          },
        }));

        // Start continuous microphone streaming for automatic interruption support
        try {
          if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            const stream = await navigator.mediaDevices.getUserMedia({
              audio: {
                channelCount: 1,
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
              },
            });
            mediaStreamRef.current = stream;

            const audioContext = new AudioContext();
            audioContextRef.current = audioContext;
            const actualSampleRate = audioContext.sampleRate;
            
            const source = audioContext.createMediaStreamSource(stream);
            const processor = audioContext.createScriptProcessor(4096, 1, 1);

            processor.onaudioprocess = (e) => {
              if (wsRef.current?.readyState === WebSocket.OPEN) {
                const inputData = e.inputBuffer.getChannelData(0);
                const pcm16 = resampleAudio(inputData, actualSampleRate);
                const base64 = arrayBufferToBase64(pcm16.buffer);
                
                wsRef.current.send(JSON.stringify({
                  type: "input_audio_buffer.append",
                  audio: base64,
                }));
              }
            };

            source.connect(processor);
            processor.connect(audioContext.destination);
          }
        } catch (err) {
          console.warn("Failed to start continuous microphone stream:", err);
          // Don't fail connection if microphone access fails - user can still use manual recording
        }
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

            case "response.interrupted":
              // OpenAI automatically interrupted because user started speaking
              stopPlayback();
              setVoiceState("recording");
              console.log("AI response interrupted by user speech");
              break;
              
            case "response.audio_transcript.done":
            case "response.output_audio_transcript.done":
              if (data.transcript) {
                addMessage("assistant", data.transcript);
              }
              break;
              
            case "conversation.item.input_audio_transcription.completed":
              if (data.transcript) {
                addMessage("user", data.transcript);
              }
              break;
              
            case "error":
              const errorMsg = data.error?.message || "An error occurred";
              console.error("OpenAI Realtime error:", data.error);
              handleError(errorMsg);
              break;
          }
        } catch (e) {
          console.error("Failed to parse WebSocket message:", e);
        }
      };

      ws.onerror = (event) => {
        console.error("WebSocket error:", event);
        handleError("WebSocket connection error");
        setConnectionState("disconnected");
      };

      ws.onclose = (event) => {
        console.log("WebSocket closed:", event.code, event.reason);
        setConnectionState("disconnected");
        setVoiceState("idle");
        stopMediaStream();
        stopPlayback();
      };

    } catch (err) {
      handleError(err instanceof Error ? err.message : "Failed to connect");
      setConnectionState("disconnected");
    }
  }, [connectionState, addMessage, handleError, stopMediaStream, stopPlayback, playAudioQueue]);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    stopMediaStream();
    stopPlayback();
    setConnectionState("disconnected");
    setVoiceState("idle");
  }, [stopMediaStream, stopPlayback]);

  const startRecording = useCallback(async () => {
    if (!wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) {
      handleError("Not connected to server");
      return;
    }

    // If microphone is already streaming (for automatic interruption), just update state
    if (mediaStreamRef.current && audioContextRef.current) {
      setVoiceState("recording");
      return;
    }

    // Check if getUserMedia is available
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      handleError("Microphone access is not supported in this browser. Please use a modern browser like Chrome, Firefox, or Edge.");
      return;
    }

    // Check if we're in a secure context (HTTPS or localhost)
    if (!window.isSecureContext && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
      handleError("Microphone access requires HTTPS. Please access the app via https:// or use localhost.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      mediaStreamRef.current = stream;

      const audioContext = new AudioContext();
      audioContextRef.current = audioContext;
      const actualSampleRate = audioContext.sampleRate;
      
      const source = audioContext.createMediaStreamSource(stream);
      const processor = audioContext.createScriptProcessor(4096, 1, 1);

      processor.onaudioprocess = (e) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
          const inputData = e.inputBuffer.getChannelData(0);
          const pcm16 = resampleAudio(inputData, actualSampleRate);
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
      if (err instanceof Error) {
        if (err.name === "NotAllowedError") {
          handleError("Microphone access denied. Please enable microphone permissions in your browser settings.");
        } else if (err.name === "NotFoundError") {
          handleError("No microphone found. Please connect a microphone and try again.");
        } else if (err.name === "NotReadableError") {
          handleError("Microphone is already in use by another application. Please close other apps using the microphone.");
        } else if (err.name === "SecurityError" || err.name === "NotSupportedError") {
          handleError("Microphone access requires HTTPS. Please access the app via https:// or use localhost.");
        } else {
          handleError(`Failed to access microphone: ${err.message || err.name}`);
        }
      } else {
        handleError("Failed to access microphone. Please check your browser permissions and try again.");
      }
    }
  }, [handleError, resampleAudio]);

  const stopRecording = useCallback(() => {
    // Don't stop the media stream - keep it running for automatic interruption
    // Only commit the audio buffer to signal end of current utterance
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: "input_audio_buffer.commit",
      }));
    }
    
    setVoiceState("processing");
  }, []);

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
      stopPlayback();
      setVoiceState("idle");
      startRecording();
    }
  }, [voiceState, startRecording, stopRecording, stopPlayback]);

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
