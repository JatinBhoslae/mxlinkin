// Profile Completeness Progress Bar
'use client';

import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/Toast';

interface ProfileCompletenessBarProps {
  userId: string;
}

export default function ProfileCompletenessBar({ userId }: ProfileCompletenessBarProps) {
  const [completeness, setCompleteness] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [sections, setSections] = useState<Record<string, boolean>>({});
  const { showToast } = useToast();

  useEffect(() => {
    fetchCompleteness();
  }, [userId]);

  const fetchCompleteness = async () => {
    try {
      const res = await fetch(`/api/profile/${userId}/completeness`);
      if (!res.ok) throw new Error('Failed to fetch');
      const data = await res.json();
      setCompleteness(data.percentage || 0);
      setSections(data.sections || {});
    } catch (error) {
      console.error('Failed to fetch profile completeness');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) return null;

  const missingSections = Object.entries(sections)
    .filter(([_, isComplete]) => !isComplete)
    .map(([section]) => section);

  return (
    <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-semibold text-blue-900">Profile Strength</h3>
        <span className="text-sm font-medium text-blue-900">{completeness}%</span>
      </div>

      {/* Progress Bar */}
      <div className="w-full bg-blue-200 rounded-full h-2 mb-3">
        <div
          className="bg-blue-600 h-2 rounded-full transition-all duration-500"
          style={{ width: `${completeness}%` }}
        />
      </div>

      {/* Missing Sections */}
      {missingSections.length > 0 && (
        <div className="text-sm text-blue-900">
          <p className="font-medium mb-2">Complete these sections to strengthen your profile:</p>
          <ul className="space-y-1">
            {missingSections.slice(0, 3).map((section) => (
              <li key={section} className="flex items-center gap-2">
                <span className="text-xs">→</span>
                <span className="capitalize">{section.replace(/_/g, ' ')}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {completeness === 100 && (
        <p className="text-sm text-green-700 font-medium">
          ✨ Your profile is complete! Keep engaging to stay visible to opportunities.
        </p>
      )}
    </div>
  );
}
