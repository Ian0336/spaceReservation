import { ReactNode, useEffect } from "react";
import { createPortal } from "react-dom";

type PortalModalProps = {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
};

export default function PortalModal({
  open,
  onClose,
  children,
}: PortalModalProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = originalOverflow;
    };
  }, [onClose, open]);

  if (!open || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="absolute inset-0 bg-black/50" />
      <div className="relative z-10 w-full max-w-xl rounded-lg border border-border bg-card shadow-lg">
        {children}
      </div>
    </div>,
    document.body,
  );
}
