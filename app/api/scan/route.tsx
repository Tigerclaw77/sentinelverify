import { NextResponse } from "next/server";
import crypto from "crypto";

function parseAAMVA(data: string) {
  const getField = (code: string) => {
    const match = data.match(new RegExp(code + "([^\n\r]+)"));
    return match ? match[1].trim() : "";
  };

  const dob = getField("DBB"); // YYYYMMDD
  const last4 = getField("DAQ")?.slice(-4) || "";
  const state = getField("DAJ") || "";

  let age = 0;

  if (dob.length === 8) {
    const year = parseInt(dob.slice(0, 4));
    const month = parseInt(dob.slice(4, 6)) - 1;
    const day = parseInt(dob.slice(6, 8));

    const birthDate = new Date(year, month, day);
    const today = new Date();

    age = today.getFullYear() - birthDate.getFullYear();
    const m = today.getMonth() - birthDate.getMonth();

    if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
  }

  return { age, last4, state };
}

function hashIdentity(data: string) {
  return crypto.createHash("sha256").update(data).digest("hex");
}

export async function POST(req: Request) {
  const start = Date.now();

  console.log("SCAN REQUEST", {
    timestamp: new Date().toISOString(),
  });

  const body = await req.json();
  const { raw } = body;

  if (!raw) {
    return NextResponse.json({ error: "Missing scan data" }, { status: 400 });
  }

  const parsed = parseAAMVA(raw);

  console.log("PARSED", parsed);

  const identityHash = hashIdentity(raw);

  // 🔹 Default policy (can be dynamic later)
  let result: "green" | "yellow" | "red" = "red";

  if (parsed.age >= 21) result = "green";
  else if (parsed.age >= 18) result = "yellow";

  console.log("RESULT", {
    result,
    last4: parsed.last4,
  });

  const event = {
    timestamp: new Date().toISOString(),
    result,
    identity_hash: identityHash,
    license_last4: parsed.last4,
    state: parsed.state,
  };

  console.log("EVENT", event);

  console.log("SCAN COMPLETE", {
    duration_ms: Date.now() - start,
  });

  return NextResponse.json({
    success: true,
    result,
    last4: parsed.last4,
    event,
  });
}
