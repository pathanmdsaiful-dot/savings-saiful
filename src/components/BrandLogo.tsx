import React from 'react';

interface BrandLogoProps {
  size?: number;
  className?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36, className = '' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#047857" />
      <rect x="13" y="17" width="32" height="31" rx="5" fill="#FFFFFF" />
      <rect x="13" y="17" width="32" height="10" rx="5" fill="#D1FAE5" />
      <circle cx="21" cy="22" r="1.8" fill="#047857" />
      <circle cx="29" cy="22" r="1.8" fill="#047857" />
      <circle cx="37" cy="22" r="1.8" fill="#047857" />
      <rect x="18" y="31" width="6" height="5" rx="1.5" fill="#047857" fillOpacity="0.22" />
      <rect x="26" y="31" width="6" height="5" rx="1.5" fill="#047857" fillOpacity="0.22" />
      <rect x="18" y="38" width="6" height="5" rx="1.5" fill="#047857" fillOpacity="0.22" />
      <circle cx="41" cy="41" r="11" fill="#047857" />
      <circle cx="41" cy="41" r="9" fill="#FFFFFF" />
      <path
        d="M36.8 41.2L39.8 44.2L45.5 38"
        stroke="#047857"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
