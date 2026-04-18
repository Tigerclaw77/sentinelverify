import { NextRequest, NextResponse } from "next/server";
import { providers } from "@/lib/face/providers";

// =========================
// Types
// =========================

type ProviderName = "aws" | "azure" | "facetec";

type FaceResult = {
  provider: ProviderName;
  confidence: number; // 0–1
  decision: "PASS" | "FAIL";
};

type FinalResult = "PASS" | "FAIL" | "UNCERTAIN";

// =========================
// Config (tune later)
// =========================

const CONFIG = {
  fastPassThreshold: 0.9,
  hardFailThreshold: 0.5,
  passScore: 0.8,
  uncertainScore: 0.6,
  weights: {
    aws: 1,
    azure: 1,
    facetec: 2,
  },
};

// =========================
// MOCK PROVIDERS (replace later)
// =========================

import { CompareFacesCommand } from "@aws-sdk/client-rekognition";
import { rekognition } from "@/lib/face/awsClient";

async function fetchImageBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch image: " + url);
  const arrayBuffer = await res.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

async function runAWS(idImageUrl: string, selfieImageUrl: string): Promise<FaceResult> {
  try {
    const sourceBytes = await fetchImageBytes(idImageUrl);
    const targetBytes = await fetchImageBytes(selfieImageUrl);

    const command = new CompareFacesCommand({
      SourceImage: { Bytes: sourceBytes },
      TargetImage: { Bytes: targetBytes },
      SimilarityThreshold: 0, // we handle threshold ourselves
    });

    const response = await rekognition.send(command);

    const match = response.FaceMatches?.[0];
    const similarity = match?.Similarity ?? 0;

    const confidence = similarity / 100;

    return {
      provider: "aws",
      confidence,
      decision: confidence >= 0.75 ? "PASS" : "FAIL",
    };
  } catch (err) {
    console.error("AWS Rekognition error:", err);

    // Fail CLOSED (important for security)
    return {
      provider: "aws",
      confidence: 0,
      decision: "FAIL",
    };
  }
}

async function runAzure(idImageUrl: string, selfieImageUrl: string): Promise<FaceResult> {
  // TODO: replace with Azure Face API
  const confidence = Math.random() * 0.5 + 0.4; // 0.4–0.9
  return {
    provider: "azure",
    confidence,
    decision: confidence >= 0.7 ? "PASS" : "FAIL",
  };
}

async function runFaceTec(idImageUrl: string, selfieImageUrl: string): Promise<FaceResult> {
  // TODO: replace with FaceTec
  const confidence = Math.random() * 0.4 + 0.6; // 0.6–1.0
  return {
    provider: "facetec",
    confidence,
    decision: confidence >= 0.8 ? "PASS" : "FAIL",
  };
}

// =========================
// Aggregation Logic
// =========================

function aggregateResults(results: FaceResult[]) {
  const passes = results.filter((r) => r.decision === "PASS").length;

  const totalWeight =
    CONFIG.weights.aws +
    CONFIG.weights.azure +
    CONFIG.weights.facetec;

  const weightedScore =
    results.reduce((sum, r) => {
      const weight = CONFIG.weights[r.provider];
      return sum + r.confidence * weight;
    }, 0) / totalWeight;

  let result: FinalResult = "FAIL";
  let reason = "default_fail";

  if (passes >= 2 && weightedScore >= CONFIG.passScore) {
    result = "PASS";
    reason = "consensus_pass";
  } else if (weightedScore >= CONFIG.uncertainScore) {
    result = "UNCERTAIN";
    reason = "borderline";
  } else {
    result = "FAIL";
    reason = "low_score";
  }

  return {
    result,
    weightedScore,
    passes,
    reason,
  };
}

// =========================
// Route
// =========================

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    const { idImageUrl, selfieImageUrl } = body;

    if (!idImageUrl || !selfieImageUrl) {
      return NextResponse.json(
        { error: "Missing idImageUrl or selfieImageUrl" },
        { status: 400 }
      );
    }

    // =========================
    // STEP 1 — AWS (fast path)
    // =========================

    const aws = await runAWS(idImageUrl, selfieImageUrl);

    if (aws.confidence >= CONFIG.fastPassThreshold) {
      return NextResponse.json({
        result: "PASS",
        confidence: aws.confidence,
        engines: [aws],
        reason: "fast_pass",
      });
    }

    if (aws.confidence < CONFIG.hardFailThreshold) {
      return NextResponse.json({
        result: "FAIL",
        confidence: aws.confidence,
        engines: [aws],
        reason: "hard_fail",
      });
    }

    // =========================
    // STEP 2 — Escalation
    // =========================

    const [azure, facetec] = await Promise.all([
      runAzure(idImageUrl, selfieImageUrl),
      runFaceTec(idImageUrl, selfieImageUrl),
    ]);

    const results = [aws, azure, facetec];

    // =========================
    // STEP 3 — Aggregate
    // =========================

    const agg = aggregateResults(results);

    return NextResponse.json({
      result: agg.result,
      confidence: agg.weightedScore,
      engines: results,
      reason: agg.reason,
    });
  } catch (err) {
    console.error("verify error:", err);

    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// Disable GET
export async function GET() {
  return NextResponse.json(
    { error: "Method not allowed" },
    { status: 405 }
  );
}