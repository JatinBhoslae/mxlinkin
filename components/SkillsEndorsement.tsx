// Skills Endorsement Component
'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

interface SkillsEndorsementProps {
  userId: string;
  skills: Array<{
    id: string;
    name: string;
    endorsements?: any[];
    isEndorsedByMe?: boolean;
  }>;
  isOwnProfile?: boolean;
  onSkillsUpdated?: () => void;
}

export default function SkillsEndorsement({
  userId,
  skills,
  isOwnProfile,
  onSkillsUpdated,
}: SkillsEndorsementProps) {
  const [endorsedSkills, setEndorsedSkills] = useState<Set<string>>(
    new Set(skills.filter(s => s.isEndorsedByMe).map(s => s.id))
  );
  const [isEndorsing, setIsEndorsing] = useState(false);
  const { showToast } = useToast();

  const handleEndorse = async (skillId: string) => {
    setIsEndorsing(true);
    try {
      const isEndorsed = endorsedSkills.has(skillId);
      const res = await fetch(`/api/skills/${skillId}/endorse`, {
        method: isEndorsed ? 'DELETE' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId }),
      });

      if (!res.ok) throw new Error('Failed to endorse');

      const newEndorsedSkills = new Set(endorsedSkills);
      if (isEndorsed) {
        newEndorsedSkills.delete(skillId);
        showToast('Endorsement removed', 'info');
      } else {
        newEndorsedSkills.add(skillId);
        showToast('Skill endorsed!', 'success');
      }
      setEndorsedSkills(newEndorsedSkills);
      onSkillsUpdated?.();
    } catch (error) {
      showToast('Failed to endorse skill', 'error');
    } finally {
      setIsEndorsing(false);
    }
  };

  return (
    <div className="space-y-3">
      {skills.map((skill) => {
        const endorsementCount = skill.endorsements?.length || 0;
        const isEndorsed = endorsedSkills.has(skill.id);

        return (
          <div key={skill.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{skill.name}</span>
                {endorsementCount > 0 && (
                  <Badge variant="info" size="sm">
                    {endorsementCount} endorsement{endorsementCount !== 1 ? 's' : ''}
                  </Badge>
                )}
              </div>
              {endorsementCount > 0 && (
                <p className="text-xs text-gray-600 mt-1">
                  {skill.endorsements?.map((e: any) => e.endorser?.name).join(', ')}
                </p>
              )}
            </div>

            {!isOwnProfile && (
              <Button
                size="sm"
                variant={isEndorsed ? 'primary' : 'outline'}
                onClick={() => handleEndorse(skill.id)}
                disabled={isEndorsing}
              >
                {isEndorsed ? '✓ Endorsed' : 'Endorse'}
              </Button>
            )}
          </div>
        );
      })}

      {skills.length === 0 && (
        <p className="text-gray-500 text-center py-4">
          {isOwnProfile ? 'Add skills to get endorsed' : 'No skills listed'}
        </p>
      )}
    </div>
  );
}
