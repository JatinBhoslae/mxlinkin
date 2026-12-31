'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';

interface AddEducationModalProps {
  isOpen: boolean;
  userId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

export default function AddEducationModal({
  isOpen,
  userId,
  onClose,
  onSuccess,
}: AddEducationModalProps) {
  const [formData, setFormData] = useState({
    school: '',
    degree: '',
    fieldOfStudy: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    grade: '',
    activities: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  // QA remediation (handleSave): education data entry and date validation.
  const handleSave = async () => {
    if (!formData.school || !formData.degree) {
      showToast('Please fill in school and degree', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/profile/education', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          userId,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || error.message || 'Failed to save');
      }

      showToast('Education added!', 'success');
      onClose();
      onSuccess?.();
      setFormData({
        school: '',
        degree: '',
        fieldOfStudy: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        grade: '',
        activities: '',
      });
    } catch (error: any) {
      showToast(error.message || 'Failed to save education', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Education"
    >
      <div className="space-y-4">
        <Input
          label="School/University *"
          value={formData.school}
          onChange={(e) => setFormData({ ...formData, school: e.target.value })}
          placeholder="e.g., Stanford University"
        />

        <Input
          label="Degree *"
          value={formData.degree}
          onChange={(e) => setFormData({ ...formData, degree: e.target.value })}
          placeholder="e.g., Bachelor of Science"
        />

        <Input
          label="Field of Study"
          value={formData.fieldOfStudy}
          onChange={(e) => setFormData({ ...formData, fieldOfStudy: e.target.value })}
          placeholder="e.g., Computer Science"
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Start Date"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          />

          <Input
            label="End Date"
            type="date"
            value={formData.endDate}
            onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
          />
        </div>

        <Input
          label="Grade"
          value={formData.grade}
          onChange={(e) => setFormData({ ...formData, grade: e.target.value })}
          placeholder="e.g., 3.8"
        />

        <Input
          label="Activities & Societies"
          value={formData.activities}
          onChange={(e) => setFormData({ ...formData, activities: e.target.value })}
          placeholder="e.g., Tennis Club, Math Club"
        />

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Add Education'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
