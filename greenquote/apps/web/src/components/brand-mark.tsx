/**
 * GreenQuote mark: a rising sun over a roof line, drawn as one shape.
 * The sun is the warm accent (subsidy / savings); the roof is the brand green.
 */
export function BrandMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={`shrink-0 ${className}`} aria-hidden focusable="false">
      <rect width="32" height="32" rx="9" fill="#0F7A4F" />
      <circle cx="16" cy="14" r="6" fill="#F2A900" />
      {/* Roof drawn over the sun so it reads as a sunrise behind the house. */}
      <path d="M5 24 16 16l11 8Z" fill="#0F7A4F" stroke="#FFFFFF" strokeWidth="2.4" strokeLinejoin="round" />
    </svg>
  );
}
