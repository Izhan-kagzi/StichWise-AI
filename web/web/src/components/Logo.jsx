export default function Logo({ size = 36 }) {
  return (
    <svg className="logo-mark" width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <rect width="36" height="36" rx="10" fill="var(--logo-bg)" />
      <path d="M8 25 L25 8 L29 12 L12 29 Z" fill="var(--logo-accent)" />
      <path d="M12 21l2.2 2.2M15.5 17.5l1.6 1.6M19 14l2.2 2.2M22.5 10.5l1.6 1.6" stroke="var(--logo-bg)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}
