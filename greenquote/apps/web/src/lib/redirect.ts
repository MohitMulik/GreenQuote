/** Default landing page after sign-in for each role. */
export function homePathForRole(role: string | undefined): string {
  switch (role) {
    case "operations":
      return "/admin/review-queue";
    case "lender_user":
      return "/lender/dashboard";
    default:
      return "/contractor/pipeline";
  }
}

/**
 * Only allow same-origin relative paths (blocks open redirects such as `//evil.com` or `/\evil.com`).
 * Returns `fallback` for anything else.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = "/contractor/pipeline"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
