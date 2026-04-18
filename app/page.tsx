import Link from "next/link";

export default function Home() {
  return (
    <main style={{ padding: 40 }}>
      <h1>SentinelVerify</h1>

      <p style={{ fontSize: 18, marginTop: 10 }}>
        Fast, consistent ID verification with a defensible audit trail.
      </p>

      <div style={{ marginTop: 30 }}>
        <Link
          href="/scan"
          style={{
            padding: "12px 20px",
            background: "#0070f3",
            color: "white",
            textDecoration: "none",
            borderRadius: 6,
          }}
        >
          Open Scanner
        </Link>
      </div>
    </main>
  );
}