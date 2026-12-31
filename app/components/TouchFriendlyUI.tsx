'use client'

import { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react'

interface TouchFriendlyButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'danger'
  size?: 'sm' | 'md' | 'lg'
  fullWidth?: boolean
}

export function TouchFriendlyButton({
  children,
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  ...props
}: TouchFriendlyButtonProps) {
  const baseClasses = 'font-semibold rounded-lg transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed'

  const sizeClasses = {
    sm: 'px-3 py-2 text-sm min-h-[40px]', // Min touch target
    md: 'px-4 py-3 text-base min-h-[48px]', // iOS recommended 48x48
    lg: 'px-6 py-4 text-lg min-h-[56px]'
  }

  const variantClasses = {
    primary: 'bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 active:bg-gray-400',
    danger: 'bg-red-600 text-white hover:bg-red-700 active:bg-red-800'
  }

  return (
    <button
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}

interface TouchFriendlyInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function TouchFriendlyInput({
  label,
  error,
  className = '',
  ...props
}: TouchFriendlyInputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-gray-900 mb-2">
          {label}
        </label>
      )}
      <input
        className={`
          w-full
          px-4 py-3
          text-base
          min-h-[48px]
          border-2
          rounded-lg
          transition-colors
          focus:outline-none
          focus:border-blue-500
          disabled:bg-gray-100
          disabled:cursor-not-allowed
          ${error ? 'border-red-500' : 'border-gray-300'}
          ${className}
        `}
        {...props}
      />
      {error && (
        <p className="text-red-600 text-sm mt-2">{error}</p>
      )}
    </div>
  )
}
