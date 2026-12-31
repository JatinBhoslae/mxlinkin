// Dropdown Menu Component
'use client';

import { useState, useRef, useEffect } from 'react';

interface DropdownProps {
  trigger: React.ReactNode;
  children: React.ReactNode;
  align?: 'left' | 'right';
}

export const Dropdown = ({ trigger, children, align = 'right' }: DropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)}>
        {trigger}
      </div>
      
      {isOpen && (
        <div className={`absolute top-full mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50 ${align === 'right' ? 'right-0' : 'left-0'}`}>
          {children}
        </div>
      )}
    </div>
  );
};

export const DropdownItem = ({ 
  children, 
  onClick,
  icon,
  danger = false 
}: { 
  children: React.ReactNode; 
  onClick?: () => void;
  icon?: React.ReactNode;
  danger?: boolean;
}) => (
  <button
    onClick={onClick}
    className={`w-full px-4 py-2 text-left hover:bg-gray-100 flex items-center gap-3 ${danger ? 'text-red-600' : 'text-gray-700'}`}
  >
    {icon && <span className="w-5 h-5">{icon}</span>}
    {children}
  </button>
);

export const DropdownDivider = () => (
  <div className="my-1 border-t border-gray-200" />
);
