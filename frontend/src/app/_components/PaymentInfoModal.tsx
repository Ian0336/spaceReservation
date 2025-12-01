import PortalModal from "./PortalModal";
import { formatDate, summarizeHours } from "@/lib/utils";

type PaymentInfoModalProps = {
  open: boolean;
  onClose: () => void;
  paymentInfo: string;
  spaceName: string;
  date: string;
  hours: number[];
  totalPrice: number;
};

export default function PaymentInfoModal({
  open,
  onClose,
  paymentInfo,
  spaceName,
  date,
  hours,
  totalPrice,
}: PaymentInfoModalProps) {
  return (
    <PortalModal open={open} onClose={onClose}>
      <div className="flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="text-lg font-semibold">付款資訊</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 hover:bg-muted"
            aria-label="關閉"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
              className="h-5 w-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              場地
            </h3>
            <p className="text-base">{spaceName}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              預約日期
            </h3>
            <p className="text-base">{formatDate(date.split("T")[0])}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              預約時段
            </h3>
            <p className="text-base">{summarizeHours(hours)}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              總金額
            </h3>
            <p className="text-lg font-semibold">NT$ {totalPrice.toFixed(0)}</p>
          </div>

          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              匯款資訊
            </h3>
            <div className="bg-muted rounded-lg p-4">
              <pre className="text-sm whitespace-pre-wrap font-sans">
                {paymentInfo || "暫無付款資訊"}
              </pre>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 border-t border-border p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
          >
            關閉
          </button>
        </div>
      </div>
    </PortalModal>
  );
}

