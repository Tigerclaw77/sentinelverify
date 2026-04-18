export type ProviderName = "aws" | "facepp";

export type FaceResult = {
  provider: ProviderName;
  confidence: number;
  decision: "PASS" | "FAIL";
};