"use client";

import { useEffect, useRef, useState } from "react";

function getDeviceId() {
  if (typeof window === "undefined") return "unknown";

  let id = localStorage.getItem("device_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("device_id", id);
  }
  return id;
}

export default function ScanPage() {
  const [rawScan, setRawScan] = useState("");
  const [result, setResult] = useState<null | {
    result: "green" | "yellow" | "red";
    last4: string;
  }>(null);

  const inputRef = useRef<HTMLInputElement>(null);
  const deviceIdRef = useRef<string>("unknown");

  useEffect(() => {
    deviceIdRef.current = getDeviceId();
    inputRef.current?.focus();
  }, []);

  async function handleScan(e: React.ChangeEvent<HTMLInputElement>) {
    const value = e.target.value;
    setRawScan(value);

    // Scanner dumps full string quickly
    if (value.length > 50) {
      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-device-id": deviceIdRef.current,
          },
          body: JSON.stringify({ raw: value }),
        });

        const data = await res.json();

        setResult({
          result: data.result,
          last4: data.last4,
        });

        // Clear input + reset after delay
        setTimeout(() => {
          setRawScan("");
          setResult(null);
          inputRef.current?.focus();
        }, 1500);
      } catch (err) {
        console.error("Scan error", err);
      }
    }
  }

  const bgColor =
    result?.result === "green"
      ? "#1e7e34"
      : result?.result === "yellow"
      ? "#856404"
      : result?.result === "red"
      ? "#721c24"
      : "#111";

  const label =
    result?.result === "green"
      ? "✔ CLEAR"
      : result?.result === "yellow"
      ? "⚠ CHECK"
      : result?.result === "red"
      ? "✖ DENY"
      : "READY";

  return (
    <main
      style={{
        height: "100vh",
        background: bgColor,
        color: "white",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        alignItems: "center",
        padding: 20,
        textAlign: "center",
      }}
    >
      {/* Hidden input for scanner */}
      <input
        ref={inputRef}
        value={rawScan}
        onChange={handleScan}
        autoFocus
        style={{
          position: "absolute",
          opacity: 0,
          pointerEvents: "none",
        }}
      />

      {/* Main result */}
      <div style={{ fontSize: 64, fontWeight: "bold" }}>{label}</div>

      {result && (
        <div style={{ marginTop: 20, fontSize: 24 }}>
          Last4: {result.last4}
        </div>
      )}

      {!result && (
        <div style={{ marginTop: 20, fontSize: 18, opacity: 0.7 }}>
          Scan ID…
        </div>
      )}
    </main>
  );
}