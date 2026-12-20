"use client";

import { Copy } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "./copy.module.css";

export function CopyHandle({ handle }: { handle: string }) {
  const [state, setState] = useState<"idle" | "copying" | "copied" | "manual">("idle");
  const manual = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (state === "manual") {
      manual.current?.focus();
      manual.current?.select();
    }
    if (state !== "copied") return;
    const timer = window.setTimeout(() => setState("idle"), 2500);
    return () => clearTimeout(timer);
  }, [state]);

  const copy = async () => {
    if (state === "copying") return;
    setState("copying");
    try {
      await navigator.clipboard.writeText(handle);
      setState("copied");
    } catch {
      setState("manual");
    }
  };

  return (
    <div className="flex items-center flex-wrap gap-x-1">
      {state === "manual" ? (
        <input ref={manual} readOnly value={handle} aria-label="Select and copy this text"
          className="relative z-10 w-[15ch] text-sm font-mono text-accent" />
      ) : (
        <span className="font-mono text-sm text-accent">{handle}</span>
      )}
      <button type="button" className={styles.copy} data-copied={state === "copied"}
        aria-label={`Copy ${handle}`} onClick={copy}>
        <Copy size={15} aria-hidden="true" />
        <svg viewBox="0 0 48 48" width="21" height="21" aria-hidden="true">
          <circle cx="24" cy="24" r="18" pathLength="100" />
          <path d="M15 24L21.5 31L33 17" pathLength="100" />
        </svg>
      </button>
      <output className="text-xs text-fg-muted">
        {state === "copied" && "Copied"}
        {state === "manual" && "Clipboard unavailable. Copy the selected text manually."}
      </output>
    </div>
  );
}
