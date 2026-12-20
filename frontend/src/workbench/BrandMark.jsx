// RTLCopilot logo mark (chip with an "R"), drawn from the brand pack's bare
// mark. Colours come from theme tokens so it matches light and dark themes.
export default function BrandMark({ size = 24, title }) {
  return (
    <svg
      className="wb-brand-mark"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        d="M24.5 9.5V15.5M24.5 48.5V54.5M9.5 24.5H15.5M48.5 24.5H54.5M29.5 9.5V15.5M29.5 48.5V54.5M9.5 29.5H15.5M48.5 29.5H54.5M34.5 9.5V15.5M34.5 48.5V54.5M9.5 34.5H15.5M48.5 34.5H54.5M39.5 9.5V15.5M39.5 48.5V54.5M9.5 39.5H15.5M48.5 39.5H54.5"
        stroke="var(--brand-pin)" strokeWidth="2" fill="none"
      />
      <rect x="17" y="17" width="30" height="30" rx="2" fill="none" stroke="var(--brand-ink)" strokeWidth="3" />
      <circle cx="21.4" cy="21.4" r="1.5" fill="var(--brand-pin)" />
      <path d="M25.5 41.5V24H33a5.2 5.2 0 0 1 0 10.4H25.5" fill="none" stroke="var(--brand-ink)" strokeWidth="3.6" strokeMiterlimit="10" />
      <polygon points="31.74,33.09 29.26,35.71 35.38,41.5 40.62,41.5" fill="var(--brand-ink)" />
    </svg>
  );
}
