import React from 'react';
import PortalModal from '../../_components/PortalModal';
import { User } from '@/lib/type';

interface ConfirmModalProps {
  user: User;
  open: boolean;
  spaceName: string;
  date: string;
  selectedHours: number[];
  price: number;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

function formatHour(hour: number): string {
  return `${hour.toString().padStart(2, '0')}:00`;
}

function summarizeHours(hours: number[]): string {
  if (hours.length === 0) return '';
  if (hours.length === 1) return formatHour(hours[0]);

  const sorted = [...hours].sort((a, b) => a - b);
  const ranges: string[] = [];
  let start = sorted[0];
  let end = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === end + 1) {
      end = sorted[i];
    } else {
      ranges.push(start === end ? formatHour(start) : `${formatHour(start)}-${formatHour(end + 1)}`);
      start = sorted[i];
      end = sorted[i];
    }
  }
  ranges.push(start === end ? formatHour(start) : `${formatHour(start)}-${formatHour(end + 1)}`);

  return ranges.join(', ');
}

export default function ConfirmModal({
  user,
  open,
  spaceName,
  date,
  selectedHours,
  price,
  onConfirm,
  onCancel,
  loading = false,
}: ConfirmModalProps) {

  return (
    <PortalModal open={open} onClose={onCancel}>
      <header className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="text-lg font-semibold">確認預約</h2>
        <button
          type="button"
          className="text-sm uppercase tracking-wide hover:opacity-70 transition"
          onClick={onCancel}
          disabled={loading}
        >
          ✕
        </button>
      </header>

      <div className="px-4 py-6 space-y-4">
        <p className="text-sm text-muted-foreground">
          請確認以下預約資訊：
        </p>

        <div className="bg-muted rounded-lg p-4 space-y-3">
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">空間名稱</span>
            <span className="text-sm font-semibold text-right">{spaceName}</span>
          </div>

          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">預約日期</span>
            <span className="text-sm font-semibold text-right">{date}</span>
          </div>

          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">預約時段</span>
            <span className="text-sm font-semibold text-right max-w-[60%]">
              {summarizeHours(selectedHours)}
            </span>
          </div>

          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">時段數量</span>
            <span className="text-sm font-semibold text-right">
              {selectedHours.length} 小時
            </span>
          </div>
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">預約總價</span>
            <span className="text-sm font-semibold text-right">NT$ {price}</span>
          </div>
        </div>
        <div className="bg-muted rounded-lg p-4 space-y-3">
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">預約者</span>
            <span className="text-sm font-semibold text-right">{user.name}</span>
          </div>
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">聯絡 Email</span>
            <span className="text-sm font-semibold text-right">{user.email}</span>
          </div>
          <div className="flex justify-between items-start">
            <span className="text-sm font-medium text-muted-foreground">聯絡電話</span>
            <span className="text-sm font-semibold text-right">{user.phone}</span>
          </div>
        </div>
      </div>


      <footer className="flex gap-3 justify-end border-t border-border px-4 py-3 bg-muted/50">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 text-sm font-semibold rounded border border-border hover:bg-background transition disabled:opacity-50"
        >
          取消
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="px-6 py-2 text-sm font-semibold rounded bg-primary text-primary-foreground hover:opacity-90 transition disabled:opacity-50"
        >
          {loading ? '預約中...' : '確認預約'}
        </button>
      </footer>
    </PortalModal>
  );
}

