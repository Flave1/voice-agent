import { useState } from "react";
import ErrorBanner from "../ErrorBanner";

export default function ErrorBannerExample() {
  const [showError, setShowError] = useState(true);
  const [showWarning, setShowWarning] = useState(true);

  return (
    <div className="flex flex-col gap-4 w-full max-w-md">
      {showError && (
        <ErrorBanner 
          type="error" 
          message="Microphone access denied. Please enable permissions." 
          onDismiss={() => setShowError(false)}
        />
      )}
      {showWarning && (
        <ErrorBanner 
          type="warning" 
          message="Connection unstable. Audio quality may be affected." 
          onDismiss={() => setShowWarning(false)}
        />
      )}
      {!showError && !showWarning && (
        <button 
          className="text-sm text-primary underline"
          onClick={() => { setShowError(true); setShowWarning(true); }}
        >
          Show banners again
        </button>
      )}
    </div>
  );
}
