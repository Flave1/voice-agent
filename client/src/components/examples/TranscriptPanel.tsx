import { useState } from "react";
import TranscriptPanel from "../TranscriptPanel";
import type { Message } from "../TranscriptMessage";
import { Button } from "@/components/ui/button";

export default function TranscriptPanelExample() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "user",
      content: "What's the weather like today?",
      timestamp: new Date(Date.now() - 60000),
    },
    {
      id: "2",
      role: "assistant",
      content: "I don't have access to real-time weather data, but I'd be happy to help you find a weather service or discuss weather-related topics!",
      timestamp: new Date(Date.now() - 30000),
    },
  ]);

  const addMessage = () => {
    const isUser = messages.length % 2 === 0;
    const newMessage: Message = {
      id: String(messages.length + 1),
      role: isUser ? "user" : "assistant",
      content: isUser 
        ? "Tell me more about that." 
        : "Sure! What specific aspect would you like to explore?",
      timestamp: new Date(),
    };
    setMessages([...messages, newMessage]);
  };

  return (
    <div className="flex flex-col gap-4 w-full max-w-lg">
      <TranscriptPanel messages={messages} />
      <Button variant="outline" size="sm" onClick={addMessage}>
        Add Message
      </Button>
    </div>
  );
}
