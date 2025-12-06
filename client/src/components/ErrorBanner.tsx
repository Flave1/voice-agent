import { AlertCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type ErrorType = "error" | "warning";

interface ErrorBannerProps {
  type?: ErrorType;
  message: string;
  onDismiss?: () => void;
}

export default function ErrorBanner({ 
  type = "error", 
  message, 
  onDismiss 
}: ErrorBannerProps) {
  const isError = type === "error";

  return (
    <div
      className={cn(
        "flex items-center gap-3 px-4 py-3 rounded-md",
        isError 
          ? "bg-destructive/10 text-destructive border border-destructive/20" 
          : "bg-status-away/10 text-status-away border border-status-away/20"
      )}
      role="alert"
      data-testid={`banner-${type}`}
    >
      <AlertCircle className="h-4 w-4 shrink-0" />
      <span className="text-sm flex-1">{message}</span>
      {onDismiss && (
        <Button
          size="icon"
          variant="ghost"
          onClick={onDismiss}
          className="h-6 w-6"
          data-testid="button-dismiss-error"
        >
          <X className="h-3 w-3" />
        </Button>
      )}
    </div>
  );
}
