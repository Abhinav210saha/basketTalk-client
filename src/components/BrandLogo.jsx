export default function BrandLogo() {
  return (
    <span className="brandLogo" aria-hidden="true">
      <svg className="brandMark" viewBox="0 0 64 64" role="img">
        <defs>
          <linearGradient id="gcMarkGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0aa777" />
            <stop offset="100%" stopColor="#07835d" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width="56" height="56" rx="16" fill="url(#gcMarkGrad)" />
        <path d="M18 26h28l-2.2 14.5a4 4 0 0 1-3.9 3.4H24.1a4 4 0 0 1-3.9-3.4L18 26Z" fill="#ffffff" opacity="0.95" />
        
        <path d="M24 24c0-4.4 3.6-8 8-8s8 3.6 8 8" fill="none" stroke="#ffffff" strokeWidth="3.3" strokeLinecap="round" />

        <path d="M36 14c4.2-3.7 9.7-2.9 12.7 0.8-5.1 1.9-9.4 2.3-12.7-0.8Z" fill="#d5ffe6" />
      </svg>
      <span className="brandWord">
        <strong>BasketTalk</strong>
        <small>Fresh Everyday</small>
      </span>
    </span>
  );
}
