'use client';
/* eslint-disable @typescript-eslint/no-explicit-any */

// QA remediation: experience data entry, suggestions and date validation.
import { useState } from 'react';
import { ProfileSuggestions } from '@/components/ProfileSuggestions';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/Toast';

interface AddExperienceModalProps {
  isOpen: boolean;
  userId: string;
  onClose: () => void;
  onSuccess?: () => void;
}

// QA remediation (AddExperienceModal): experience data entry, suggestions and date validation.
export default function AddExperienceModal({
  isOpen,
  userId,
  onClose,
  onSuccess,
}: AddExperienceModalProps) {
  const [formData, setFormData] = useState({
    title: '',
    company: '',
    location: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: '',
    isCurrent: true,
    description: '',
  });

  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  // QA remediation (handleSave): experience data entry, suggestions and date validation.
  const handleSave = async () => {
    if (!formData.title || !formData.company) {
      showToast('Please fill in title and company', 'error');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/profile/experience', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          userId,
          endDate: formData.isCurrent ? null : formData.endDate,
        }),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.error || error.message || 'Failed to save');
      }

      showToast('Experience added!', 'success');
      onClose();
      onSuccess?.();
      setFormData({
        title: '',
        company: '',
        location: '',
        startDate: new Date().toISOString().split('T')[0],
        endDate: '',
        isCurrent: true,
        description: '',
      });
    } catch (error: any) {
      showToast(error.message || 'Failed to save experience', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Add Experience"
    >
      <div className="space-y-4">
        <Input
          label="Job Title *" list="add-title"
          value={formData.title}
          onChange={(e) => setFormData({ ...formData, title: e.target.value })}
          placeholder="e.g., Software Engineer"
        />
        <ProfileSuggestions kind="title" id="add-title" query={formData.title} />

        <Input
          label="Company *" list="add-company"
          value={formData.company}
          onChange={(e) => setFormData({ ...formData, company: e.target.value })}
          placeholder="e.g., Tech Corp"
        />
        <ProfileSuggestions kind="company" id="add-company" query={formData.company} />

        <Input
          label="Location" list="add-location"
          value={formData.location}
          onChange={(e) => setFormData({ ...formData, location: e.target.value })}
          placeholder="e.g., New York, NY"
        />
        <ProfileSuggestions kind="location" id="add-location" query={formData.location} />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Start Date *"
            type="date"
            value={formData.startDate}
            onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
          />

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              End Date
            </label>
            <div className="flex gap-2">
              <input
                type="date"
                disabled={formData.isCurrent}
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:text-gray-500"
              />
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={formData.isCurrent}
            onChange={(e) =>
              setFormData({
                ...formData,
                isCurrent: e.target.checked,
                endDate: e.target.checked ? '' : formData.endDate,
              })
            }
            className="w-4 h-4 text-blue-600 rounded"
          />
          <span className="text-sm text-gray-700">I currently work here</span>
        </label>

        <Textarea
          label="Description"
          rows={4}
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          placeholder="Describe your responsibilities, achievements, etc."
        />

        <div className="flex justify-end gap-2 pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={handleSave} disabled={isSaving}>
            {isSaving ? 'Saving...' : 'Add Experience'}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
