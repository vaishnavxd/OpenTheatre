"use client";

import { useEffect, useRef, useState } from "react";

/** Calls onChange whenever the server says something changed (and after every reconnect). EventSource retries by itself. */
export function useLive(onChange: () => void): boolean {
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; });
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const es = new EventSource("/api/stream");
    es.addEventListener("hello", () => { setOnline(true); cb.current(); });
    es.addEventListener("change", () => cb.current());
    es.onerror = () => setOnline(false);
    return () => es.close();
  }, []);
  return online;
}
