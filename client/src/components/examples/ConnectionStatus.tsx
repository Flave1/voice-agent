import ConnectionStatus from "../ConnectionStatus";

export default function ConnectionStatusExample() {
  return (
    <div className="flex flex-col gap-4">
      <ConnectionStatus state="disconnected" />
      <ConnectionStatus state="connecting" />
      <ConnectionStatus state="connected" model="gpt-realtime" />
    </div>
  );
}
