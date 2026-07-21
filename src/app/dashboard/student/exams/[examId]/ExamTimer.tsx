"use client";

import { useEffect, useRef, useState } from "react";
import { finishExamAttempt } from "./actions";

export default function ExamTimer({
  deadline,
  attemptId,
  examId,
}: {
  deadline: string;
  attemptId: string;
  examId: string;
}) {
  const [remainingMs, setRemainingMs] = useState(
    () => new Date(deadline).getTime() - Date.now()
  );
  const hasFinished = useRef(false);

  useEffect(() => {
    const interval = setInterval(() => {
      const ms = new Date(deadline).getTime() - Date.now();
      setRemainingMs(ms);

      if (ms <= 0 && !hasFinished.current) {
        hasFinished.current = true;
        const formData = new FormData();
        formData.set("attemptId", attemptId);
        formData.set("examId", examId);
        finishExamAttempt(formData);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [deadline, attemptId, examId]);

  const totalSeconds = Math.max(0, Math.floor(remainingMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;

  return (
    <p
      className={`text-sm font-medium ${
        remainingMs < 60000 ? "text-red-600" : "text-slate-700"
      }`}
    >
      Time remaining: {minutes}:{seconds.toString().padStart(2, "0")}
    </p>
  );
}
