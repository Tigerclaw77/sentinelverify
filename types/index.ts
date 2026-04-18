export type VerificationStatus = "pending" | "passed" | "failed";

export interface VerificationSession {
  id: string;
  status: VerificationStatus;
  created_at: string;
  expires_at: string;
}