import { CompareFacesCommand } from "@aws-sdk/client-rekognition";
import { rekognition } from "./awsClient";
import { FaceResult } from "./types";

async function fetchImageBytes(url: string): Promise<Uint8Array> {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed to fetch image: " + url);
  return new Uint8Array(await res.arrayBuffer());
}

export async function runAWS(
  idImageUrl: string,
  selfieImageUrl: string
): Promise<FaceResult> {
  try {
    const sourceBytes = await fetchImageBytes(idImageUrl);
    const targetBytes = await fetchImageBytes(selfieImageUrl);

    const command = new CompareFacesCommand({
      SourceImage: { Bytes: sourceBytes },
      TargetImage: { Bytes: targetBytes },
      SimilarityThreshold: 0,
    });

    const response = await rekognition.send(command);

    const similarity = response.FaceMatches?.[0]?.Similarity ?? 0;
    const confidence = similarity / 100;

    return {
      provider: "aws",
      confidence,
      decision: confidence >= 0.75 ? "PASS" : "FAIL",
    };
  } catch (err) {
    console.error("AWS error:", err);

    return {
      provider: "aws",
      confidence: 0,
      decision: "FAIL",
    };
  }
}