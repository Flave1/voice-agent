import { Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export interface VoiceConfig {
  voice: string;
  instructions: string;
}

interface VoiceSettingsProps {
  config: VoiceConfig;
  onConfigChange: (config: VoiceConfig) => void;
  disabled?: boolean;
}

const VOICE_OPTIONS = [
  { value: "alloy", label: "Alloy" },
  { value: "echo", label: "Echo" },
  { value: "fable", label: "Fable" },
  { value: "onyx", label: "Onyx" },
  { value: "nova", label: "Nova" },
  { value: "shimmer", label: "Shimmer" },
];

export default function VoiceSettings({ 
  config, 
  onConfigChange,
  disabled = false 
}: VoiceSettingsProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button 
          size="icon" 
          variant="ghost" 
          disabled={disabled}
          data-testid="button-settings"
        >
          <Settings className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Voice Settings</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-6 py-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="voice">AI Voice</Label>
            <Select
              value={config.voice}
              onValueChange={(value) => 
                onConfigChange({ ...config, voice: value })
              }
            >
              <SelectTrigger id="voice" data-testid="select-voice">
                <SelectValue placeholder="Select a voice" />
              </SelectTrigger>
              <SelectContent>
                {VOICE_OPTIONS.map((option) => (
                  <SelectItem 
                    key={option.value} 
                    value={option.value}
                    data-testid={`option-voice-${option.value}`}
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="instructions">System Instructions</Label>
            <Textarea
              id="instructions"
              placeholder="You are a helpful assistant..."
              value={config.instructions}
              onChange={(e) => 
                onConfigChange({ ...config, instructions: e.target.value })
              }
              className="min-h-24 resize-none"
              data-testid="input-instructions"
            />
            <p className="text-xs text-muted-foreground">
              Define how the AI should behave during the conversation.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
