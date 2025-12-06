import TranscriptMessage from "../TranscriptMessage";

export default function TranscriptMessageExample() {
  const messages = [
    {
      id: "1",
      role: "user" as const,
      content: "Hello, can you help me with something?",
      timestamp: new Date(),
    },
    {
      id: "2",
      role: "assistant" as const,
      content: "Of course! I'd be happy to help. What would you like to know?",
      timestamp: new Date(),
    },
  ];

  return (
    <div className="flex flex-col gap-4 w-full max-w-md">
      {messages.map((msg) => (
        <TranscriptMessage key={msg.id} message={msg} />
      ))}
    </div>
  );
}
