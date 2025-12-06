import { cn } from "@/lib/utils";
import { format } from "date-fns";

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

interface TranscriptMessageProps {
  message: Message;
}

export default function TranscriptMessage({ message }: TranscriptMessageProps) {
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex flex-col gap-1 max-w-[80%]",
        isUser ? "items-end self-end" : "items-start self-start"
      )}
      data-testid={`message-${message.role}-${message.id}`}
    >
      <div
        className={cn(
          "px-4 py-2 rounded-2xl",
          isUser
            ? "bg-primary text-primary-foreground rounded-br-md"
            : "bg-muted text-foreground rounded-bl-md"
        )}
      >
        <p className="text-sm leading-relaxed">{message.content}</p>
      </div>
      <span className="text-[11px] text-muted-foreground px-1">
        {format(message.timestamp, "h:mm a")}
      </span>
    </div>
  );
}
