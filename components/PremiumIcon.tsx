interface PremiumIconProps {
  className?: string
  title?: string
}

export function PremiumIcon({ className = 'h-5 w-5', title }: PremiumIconProps) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" fill="#E7A33E" />
      <rect x="1.5" y="1.5" width="21" height="21" rx="3.5" stroke="#A66A16" strokeWidth="0.8" />
      <circle cx="10.1" cy="8.2" r="2.35" fill="#FFF8E8" />
      <path
        d="M5.8 17.2v-1.05c0-2.55 1.82-4.45 4.3-4.45 2.47 0 4.3 1.9 4.3 4.45v1.05H5.8Z"
        fill="#FFF8E8"
      />
      <path
        d="M16.6 5.1l.68 1.84 1.82.67-1.82.68-.68 1.83-.67-1.83-1.83-.68 1.83-.67.67-1.84Z"
        fill="#FFF8E8"
      />
    </svg>
  )
}
