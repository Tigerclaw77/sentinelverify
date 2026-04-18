import { FaceResult } from "./types";

export async function runFacePP(
  idImageUrl: string,
  selfieImageUrl: string
): Promise<FaceResult> {
  try {
    const formData = new FormData();
    formData.append("api_key", process.env.FACEPP_API_KEY!);
    formData.append("api_secret", process.env.FACEPP_API_SECRET!);
    formData.append("image_url1", idImageUrl);
    formData.append("image_url2", selfieImageUrl);

    const res = await fetch(
      "https://api-us.faceplusplus.com/facepp/v3/compare",
      {
        method: "POST",
        body: formData,
      }
    );

    const data = await res.json();

    const confidence = (data.confidence ?? 0) / 100;

    return {
      provider: "facepp",
      confidence,
      decision: confidence >= 0.75 ? "PASS" : "FAIL",
    };
  } catch (err) {
    console.error("Face++ error:", err);

    return {
      provider: "facepp",
      confidence: 0,
      decision: "FAIL",
    };
  }
}