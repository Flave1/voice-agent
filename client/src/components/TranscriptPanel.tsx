import { useEffect, useRef } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import TranscriptMessage, { type Message } from "./TranscriptMessage";

interface TranscriptPanelProps {
  messages: Message[];
}

export default function TranscriptPanel({ messages }: TranscriptPanelProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  if (messages.length === 0) {
    return (
      <div 
        className="flex items-center justify-center h-48 text-muted-foreground text-sm"
        data-testid="transcript-empty"
      >
        Your conversation will appear here
      </div>
    );
  }

  return (
    <ScrollArea 
      className="h-64 w-full"
      ref={scrollRef}
      data-testid="transcript-panel"
    >
      <div className="flex flex-col gap-4 p-4">
        {messages.map((message) => (
          <TranscriptMessage key={message.id} message={message} />
        ))}
      </div>
    </ScrollArea>
  );
}
