export function isExpired(expiresAt: string) {
  return new Date(expiresAt).getTime() < Date.now();
}