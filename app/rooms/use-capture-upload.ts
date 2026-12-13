"use client";

// 캡처 한 장을 올리는 순서예요. "캡처로 넣기"와 "캡처 추가"가 같이 써요.
// ① 파일 확인(형식, 10MB) → ② 서버에 올릴 자리 받기 → ③ 저장 공간에 바로 올리기 → ④ 서버가 방·캡처 줄 만들기
import { useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { CAPTURE_BUCKET, CAPTURE_MESSAGES, checkCaptureFile } from "@/lib/captures";
import { finishCaptureUpload, planCaptureUpload } from "./actions";

// 저장 공간이 거절한 이유를 쉬운 말로 바꿔요.
function storageMessage(error: { message?: string; statusCode?: string; status?: number }) {
  const text = `${error.statusCode ?? ""} ${error.status ?? ""} ${error.message ?? ""}`.toLowerCase();
  if (text.includes("413") || text.includes("size")) return CAPTURE_MESSAGES.tooBig;
  if (text.includes("mime") || text.includes("415")) return CAPTURE_MESSAGES.notImage;
  return CAPTURE_MESSAGES.failed;
}

export function useCaptureUpload(
  onDone: (roomId: string, captureId: string) => void,
  roomId?: string,
) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function upload(file: File) {
    setError(null);
    const fileError = checkCaptureFile(file);
    if (fileError) {
      setError(fileError);
      return;
    }

    startTransition(async () => {
      try {
        const plan = await planCaptureUpload(roomId);
        if (!plan.ok) {
          setError(plan.message);
          return;
        }

        const supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from(CAPTURE_BUCKET)
          .upload(plan.path, file, { contentType: file.type, upsert: false });
        if (uploadError) {
          setError(storageMessage(uploadError as never));
          return;
        }

        const done = await finishCaptureUpload(plan.roomId, plan.path, roomId === undefined);
        if (!done.ok) {
          setError(done.message);
          return;
        }
        onDone(done.roomId, done.captureId);
      } catch {
        setError(CAPTURE_MESSAGES.failed);
      }
    });
  }

  return { upload, pending, error };
}
