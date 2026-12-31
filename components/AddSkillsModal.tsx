'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

// QA remediation: recognized skill search and selection.
import { useState } from 'react';
import { SKILLS } from '@/lib/profile-catalog';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';

interface AddSkillsModalProps {
  isOpen: boolean;
  userId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

// QA remediation (AddSkillsModal): recognized skill search and selection.
export default function AddSkillsModal({
  isOpen,
  userId,
  onClose,
  onSuccess,
}: AddSkillsModalProps) {
  const [skillName, setSkillName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  // QA remediation (handleSave): recognized skill search and selection.
  const handleSave = async () => {
    if (!skillName.trim()) {
      showToast('Please enter a skill name', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/profile/skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: skillName.trim(),
          userId,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || error.message || 'Failed to save');
      }

      showToast('Skill added!', 'success');
      onClose();
      onSuccess?.();
      setSkillName('');
    } catch (error: any) {
      showToast(error.message || 'Failed to add skill', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Skill"
    >
      <div className="space-y-4">
        <Input
          label="Skill Name *" list="profile-skill-suggestions"
          value={skillName}
          onChange={(e) => setSkillName(e.target.value)}
          placeholder="e.g., React, Python, Project Management"
          onKeyPress={(e) => {
            if (e.key === 'Enter') {
              handleSave();
            }
          }}
        />

        <datalist id="profile-skill-suggestions">{SKILLS.map(skill => <option key={skill} value={skill} />)}</datalist>
        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Adding...' : 'Add Skill'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
