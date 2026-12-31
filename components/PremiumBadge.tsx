'use client'

interface PremiumBadgeProps {
  tier?: 'gold' | 'platinum' | 'diamond'
  size?: 'sm' | 'md' | 'lg'
  showLabel?: boolean
  className?: string
}

export function PremiumBadge({ 
  tier = 'gold', 
  size = 'md',
  showLabel = false,
  className = ''
}: PremiumBadgeProps) {
  const badgeConfig = {
    gold: {
      color: 'from-yellow-400 to-yellow-500',
      textColor: 'text-yellow-900',
      bgColor: 'bg-yellow-50',
      label: 'Premium'
    },
    platinum: {
      color: 'from-slate-300 to-slate-400',
      textColor: 'text-slate-900',
      bgColor: 'bg-slate-50',
      label: 'Premium Plus'
    },
    diamond: {
      color: 'from-cyan-300 to-blue-400',
      textColor: 'text-blue-900',
      bgColor: 'bg-blue-50',
      label: 'Premium Max'
    }
  }

  const config = badgeConfig[tier]
  
  const sizeConfig = {
    sm: { badge: 'w-4 h-4', star: 'w-2.5 h-2.5', text: 'text-xs' },
    md: { badge: 'w-6 h-6', star: 'w-4 h-4', text: 'text-sm' },
    lg: { badge: 'w-8 h-8', star: 'w-5 h-5', text: 'text-base' }
  }

  const sizes = sizeConfig[size]

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div 
        className={`${sizes.badge} rounded-full bg-gradient-to-br ${config.color} flex items-center justify-center shadow-lg relative group cursor-help`}
        title={`MXLinkin ${config.label} Member`}
      >
        {/* Star Icon */}
        <svg
          className={`${sizes.star} text-white`}
          fill="currentColor"
          viewBox="0 0 20 20"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>

        {/* Tooltip */}
        <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-gray-900 text-white text-xs rounded-lg whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
          MXLinkin {config.label}
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
        </div>
      </div>

      {showLabel && (
        <span className={`${sizes.text} font-semibold ${config.textColor}`}>
          {config.label}
        </span>
      )}
    </div>
  )
}

// Standalone label version for profiles
export function PremiumLabel({ 
  tier = 'gold',
  className = ''
}: { 
  tier?: 'gold' | 'platinum' | 'diamond'
  className?: string
}) {
  const tierConfig = {
    gold: { label: 'Premium', color: 'text-yellow-600', bg: 'bg-yellow-100' },
    platinum: { label: 'Premium Plus', color: 'text-slate-600', bg: 'bg-slate-100' },
    diamond: { label: 'Premium Max', color: 'text-blue-600', bg: 'bg-blue-100' }
  }

  const config = tierConfig[tier]

  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-semibold ${config.color} ${config.bg} ${className}`}>
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      {config.label}
    </span>
  )
}
