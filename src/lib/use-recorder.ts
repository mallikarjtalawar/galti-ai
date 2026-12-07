"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type RecorderState = "idle" | "recording" | "recorded";

const MIME_TYPES = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
export const LEVEL_BARS = 28;

/**
 * Records from the microphone with MediaRecorder. Stops automatically at maxSeconds.
 * While recording, `levels` holds the live loudness (0..1) of the last few moments,
 * for drawing a waveform.
 */
export function useRecorder(maxSeconds = 60) {
  const [state, setState] = useState<RecorderState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [levels, setLevels] = useState<number[]>(() => Array(LEVEL_BARS).fill(0));

  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAt = useRef(0);
  const audioCtx = useRef<AudioContext | null>(null);
  const raf = useRef<number | null>(null);

  const stopMeter = () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    raf.current = null;
    audioCtx.current?.close().catch(() => {});
    audioCtx.current = null;
  };

  const cleanupTimer = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
  };

  const stop = useCallback(() => {
    cleanupTimer();
    stopMeter();
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  const startMeter = (stream: MediaStream) => {
    try {
      const ctx = new AudioContext();
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      ctx.createMediaStreamSource(stream).connect(analyser);
      audioCtx.current = ctx;
      const data = new Uint8Array(analyser.fftSize);
      let last = 0;
      const tick = (t: number) => {
        raf.current = requestAnimationFrame(tick);
        if (t - last < 70) return; // ~14 updates a second is plenty
        last = t;
        analyser.getByteTimeDomainData(data);
        let sum = 0;
        for (const v of data) sum += ((v - 128) / 128) ** 2;
        const rms = Math.min(1, Math.sqrt(sum / data.length) * 4);
        setLevels((l) => [...l.slice(1), rms]);
      };
      raf.current = requestAnimationFrame(tick);
    } catch {
      /* the waveform is decoration; recording still works without it */
    }
  };

  const start = useCallback(async () => {
    setError(null);
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setError("Recording isn't supported in this browser. Try Chrome, Edge or Safari.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Microphone access is blocked. Allow it in your browser's site settings, then try again.");
      return;
    }

    const mimeType = MIME_TYPES.find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    chunks.current = [];
    rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const b = new Blob(chunks.current, { type: rec.mimeType || mimeType || "audio/webm" });
      setBlob(b);
      setUrl((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(b);
      });
      setSeconds(Math.round((Date.now() - startedAt.current) / 1000));
      setState("recorded");
    };

    recorder.current = rec;
    startedAt.current = Date.now();
    setSeconds(0);
    setLevels(Array(LEVEL_BARS).fill(0));
    rec.start(250);
    setState("recording");
    startMeter(stream);
    timer.current = setInterval(() => {
      const s = Math.floor((Date.now() - startedAt.current) / 1000);
      setSeconds(s);
      if (s >= maxSeconds) stop();
    }, 250);
  }, [maxSeconds, stop]);

  const reset = useCallback(() => {
    stop();
    setBlob(null);
    setUrl((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setSeconds(0);
    setLevels(Array(LEVEL_BARS).fill(0));
    setState("idle");
  }, [stop]);

  useEffect(
    () => () => {
      cleanupTimer();
      stopMeter();
      if (recorder.current?.state === "recording") recorder.current.stop();
    },
    [],
  );

  return { state, seconds, blob, url, error, levels, start, stop, reset };
}
