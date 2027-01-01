"use client";

// 결과 알림: 화면 아래에 떴다가 3초 뒤 사라져요. (docs/design.md)
// 저장할 때마다 show()를 부르면 다시 떠요.
import { useState } from "react";

export function useToast() {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);
  const show = (message: string) => setToast((prev) => ({ id: (prev?.id ?? 0) + 1, message }));
  const view = (
    <div role="status" className="absolute">
      {toast && (
        <p key={toast.id} className="toast">
          {toast.message}
        </p>
      )}
    </div>
  );
  return [view, show] as const;
}
