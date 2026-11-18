"use client";

export default function RetryButton({ className, label }: { className: string; label: string }) {
  return (
    <button type="button" className={className} style={{ border: 0, padding: 0, background: "none", cursor: "pointer", fontFamily: "inherit" }} onClick={() => window.location.reload()}>
      {label}
    </button>
  );
}
