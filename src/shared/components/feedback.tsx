import { Button } from "@/shared/ui/button";
import { RefreshCw, Info } from "lucide-react";
import { userMessage } from "@/shared/lib/user-message";
export function Feedback({
  message,
  fallback,
  onRetry,
  busy = false,
}: {
  message: unknown;
  fallback: string;
  onRetry?: () => void;
  busy?: boolean;
}) {
  return (
    <div className="feedback" role="status" aria-live="polite">
      <Info size={18} aria-hidden="true" />
      <p>{userMessage(message, fallback)}</p>
      {onRetry && (
        <Button
          variant="secondary"
          type="button"
          disabled={busy}
          onClick={onRetry}
        >
          <RefreshCw size={14} aria-hidden="true" />
          Try again
        </Button>
      )}
    </div>
  );
}
