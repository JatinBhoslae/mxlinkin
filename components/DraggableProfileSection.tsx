// Draggable Profile Section Component with Edit Functionality
'use client';

import { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { useToast } from '@/components/ui/Toast';

interface DraggableProfileSectionProps {
  title: string;
  icon?: string;
  isDragging?: boolean;
  onDragStart?: (e: React.DragEvent) => void;
  onDragEnd?: (e: React.DragEvent) => void;
  isEditable?: boolean;
  isOwnProfile?: boolean;
  onEdit?: (data: any) => Promise<void>;
  children?: React.ReactNode;
  editFields?: Array<{
    name: string;
    label: string;
    type: 'text' | 'textarea' | 'date' | 'select';
    options?: { label: string; value: string }[];
  }>;
  sectionKey?: string;
}

export default function DraggableProfileSection({
  title,
  icon,
  isDragging,
  onDragStart,
  onDragEnd,
  isEditable,
  isOwnProfile,
  onEdit,
  children,
  editFields,
  sectionKey,
}: DraggableProfileSectionProps) {
  const [showEditModal, setShowEditModal] = useState(false);
  const [formData, setFormData] = useState<Record<string, string>>({});
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();

  const handleEdit = async () => {
    setIsSaving(true);
    try {
      if (onEdit) {
        await onEdit(formData);
        showToast(`${title} updated successfully!`, 'success');
        setShowEditModal(false);
      }
    } catch (error) {
      showToast(`Failed to update ${title}`, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <Card
        draggable={isOwnProfile}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        className={`${isDragging ? 'opacity-50 bg-blue-50 border-2 border-blue-400' : ''} ${isOwnProfile ? 'cursor-move' : ''}`}
      >
        <CardHeader className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {icon && <span className="text-2xl">{icon}</span>}
            <CardTitle>{title}</CardTitle>
          </div>
          {isOwnProfile && isEditable && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setShowEditModal(true)}
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {children}
        </CardContent>
      </Card>

      {/* Edit Modal */}
      {showEditModal && editFields && (
        <Modal
          isOpen={showEditModal}
          onClose={() => setShowEditModal(false)}
          title={`Edit ${title}`}
        >
          <div className="space-y-4">
            {editFields.map((field) => (
              <div key={field.name}>
                {field.type === 'textarea' ? (
                  <Textarea
                    label={field.label}
                    placeholder={field.label}
                    rows={4}
                    value={formData[field.name] || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, [field.name]: e.target.value })
                    }
                  />
                ) : field.type === 'select' ? (
                  <div>
                    <label className="block text-sm font-medium mb-2">
                      {field.label}
                    </label>
                    <select
                      className="w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      value={formData[field.name] || ''}
                      onChange={(e) =>
                        setFormData({ ...formData, [field.name]: e.target.value })
                      }
                    >
                      <option value="">Select an option</option>
                      {field.options?.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <Input
                    label={field.label}
                    type={field.type}
                    placeholder={field.label}
                    value={formData[field.name] || ''}
                    onChange={(e) =>
                      setFormData({ ...formData, [field.name]: e.target.value })
                    }
                  />
                )}
              </div>
            ))}

            <div className="flex justify-end gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setShowEditModal(false)}
              >
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleEdit}
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save'}
              </Button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
