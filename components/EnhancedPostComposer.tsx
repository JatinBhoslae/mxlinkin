// Enhanced Post Composer with all features
'use client';

import { useState, useRef } from 'react';
import { Button } from '@/components/ui/Button';
import { Textarea } from '@/components/ui/Textarea';
import { Avatar } from '@/components/ui/Avatar';
import { useToast } from '@/components/ui/Toast';
import { Modal } from '@/components/ui/Modal';

interface PostComposerProps {
  onPostCreated?: () => void;
  user: {
    name: string;
    photoUrl?: string;
    headline?: string;
  };
}

export const EnhancedPostComposer = ({ onPostCreated, user }: PostComposerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<'PUBLIC' | 'CONNECTIONS' | 'PRIVATE'>('PUBLIC');
  const [media, setMedia] = useState<File[]>([]);
  const [hashtags, setHashtags] = useState<string[]>([]);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledFor, setScheduledFor] = useState('');
  const [isPoll, setIsPoll] = useState(false);
  const [pollOptions, setPollOptions] = useState(['', '']);
  const [pollDuration, setPollDuration] = useState(7);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showToast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const extractHashtags = (text: string) => {
    const matches = text.match(/#[\w]+/g);
    return matches ? matches.map(tag => tag.substring(1)) : [];
  };

  const handleSubmit = async () => {
    if (!content.trim() && media.length === 0) {
      showToast('Please add some content or media', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      const tags = extractHashtags(content);
      
      const postData = {
        content,
        visibility,
        hashtags: tags,
        media: media.length > 0 ? media.map(f => ({ url: URL.createObjectURL(f), type: f.type })) : null,
      };

      // If scheduled
      if (isScheduled && scheduledFor) {
        await fetch('/api/posts/scheduled', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...postData,
            scheduledFor: new Date(scheduledFor).toISOString(),
          }),
        });
        showToast('Post scheduled successfully!', 'success');
      } else if (isPoll) {
        // Create poll
        const validOptions = pollOptions.filter(opt => opt.trim());
        if (validOptions.length < 2) {
          showToast('Poll must have at least 2 options', 'warning');
          return;
        }
        
        await fetch('/api/feed/polls', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            question: content,
            options: validOptions,
            duration: pollDuration,
            visibility,
          }),
        });
        showToast('Poll created successfully!', 'success');
      } else {
        // Regular post
        await fetch('/api/feed', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(postData),
        });
        showToast('Post created successfully!', 'success');
      }

      // Reset form
      setContent('');
      setMedia([]);
      setHashtags([]);
      setIsScheduled(false);
      setScheduledFor('');
      setIsPoll(false);
      setPollOptions(['', '']);
      setIsOpen(false);
      onPostCreated?.();
    } catch (error) {
      showToast('Failed to create post', 'error');
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setMedia(prev => [...prev, ...files].slice(0, 4)); // Max 4 files
  };

  return (
    <>
      {/* Trigger Button */}
      <div 
        onClick={() => setIsOpen(true)}
        className="bg-white rounded-lg p-4 shadow cursor-pointer hover:shadow-md transition-shadow"
      >
        <div className="flex items-center gap-3">
          <Avatar src={user.photoUrl} alt={user.name} size="md" fallback={user.name} />
          <div className="flex-1 px-4 py-2 border border-gray-300 rounded-full text-gray-500 hover:bg-gray-50">
            Start a post...
          </div>
        </div>
        <div className="flex items-center justify-around mt-3 pt-3 border-t">
          <button className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <svg className="w-5 h-5 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
            </svg>
            Photo
          </button>
          <button className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M2 5a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2V5zm3.293 1.293a1 1 0 011.414 0l3 3a1 1 0 010 1.414l-3 3a1 1 0 01-1.414-1.414L7.586 10 5.293 7.707a1 1 0 010-1.414zM11 12a1 1 0 100 2h3a1 1 0 100-2h-3z" clipRule="evenodd" />
            </svg>
            Article
          </button>
          <button className="flex items-center gap-2 px-4 py-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <svg className="w-5 h-5 text-purple-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M18 3a1 1 0 00-1.447-.894L8.763 6H5a3 3 0 000 6h.28l1.771 5.316A1 1 0 008 18h1a1 1 0 001-1v-4.382l6.553 3.276A1 1 0 0018 15V3z" clipRule="evenodd" />
            </svg>
            Poll
          </button>
        </div>
      </div>

      {/* Composer Modal */}
      <Modal isOpen={isOpen} onClose={() => setIsOpen(false)} title="Create a post" size="lg">
        <div className="space-y-4">
          {/* User Info */}
          <div className="flex items-center gap-3">
            <Avatar src={user.photoUrl} alt={user.name} size="md" fallback={user.name} />
            <div>
              <p className="font-semibold">{user.name}</p>
              <select 
                value={visibility}
                onChange={(e) => setVisibility(e.target.value as any)}
                className="text-sm text-gray-600 border-none bg-transparent cursor-pointer"
              >
                <option value="PUBLIC">🌐 Anyone</option>
                <option value="CONNECTIONS">👥 Connections only</option>
                <option value="PRIVATE">🔒 Only me</option>
              </select>
            </div>
          </div>

          {/* Content */}
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What do you want to talk about?"
            rows={6}
            className="resize-none"
          />

          {/* Poll Options */}
          {isPoll && (
            <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
              <p className="font-medium text-sm">Poll Options</p>
              {pollOptions.map((option, index) => (
                <input
                  key={index}
                  type="text"
                  value={option}
                  onChange={(e) => {
                    const newOptions = [...pollOptions];
                    newOptions[index] = e.target.value;
                    setPollOptions(newOptions);
                  }}
                  placeholder={`Option ${index + 1}`}
                  className="w-full px-3 py-2 border rounded-lg"
                />
              ))}
              {pollOptions.length < 4 && (
                <button
                  onClick={() => setPollOptions([...pollOptions, ''])}
                  className="text-blue-600 text-sm font-medium"
                >
                  + Add option
                </button>
              )}
              <div className="flex items-center gap-2">
                <label className="text-sm text-gray-600">Duration:</label>
                <select 
                  value={pollDuration}
                  onChange={(e) => setPollDuration(Number(e.target.value))}
                  className="px-2 py-1 border rounded"
                >
                  <option value={1}>1 day</option>
                  <option value={3}>3 days</option>
                  <option value={7}>1 week</option>
                  <option value={14}>2 weeks</option>
                </select>
              </div>
            </div>
          )}

          {/* Schedule */}
          {isScheduled && (
            <div className="p-4 bg-gray-50 rounded-lg">
              <label className="block text-sm font-medium mb-2">Schedule for</label>
              <input
                type="datetime-local"
                value={scheduledFor}
                onChange={(e) => setScheduledFor(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
                className="w-full px-3 py-2 border rounded-lg"
              />
            </div>
          )}

          {/* Media Preview */}
          {media.length > 0 && (
            <div className="grid grid-cols-2 gap-2">
              {media.map((file, index) => (
                <div key={index} className="relative">
                  <img 
                    src={URL.createObjectURL(file)} 
                    alt="Preview" 
                    className="w-full h-32 object-cover rounded-lg"
                  />
                  <button
                    onClick={() => setMedia(media.filter((_, i) => i !== index))}
                    className="absolute top-2 right-2 bg-white rounded-full p-1 shadow"
                  >
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                    </svg>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between pt-4 border-t">
            <div className="flex items-center gap-2">
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="p-2 hover:bg-gray-100 rounded-lg"
                title="Add photo"
              >
                <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4 3a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V5a2 2 0 00-2-2H4zm12 12H4l4-8 3 6 2-4 3 6z" clipRule="evenodd" />
                </svg>
              </button>
              <button 
                onClick={() => setIsPoll(!isPoll)}
                className={`p-2 hover:bg-gray-100 rounded-lg ${isPoll ? 'bg-blue-50' : ''}`}
                title="Create poll"
              >
                <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 11a1 1 0 011-1h2a1 1 0 011 1v5a1 1 0 01-1 1H3a1 1 0 01-1-1v-5zM8 7a1 1 0 011-1h2a1 1 0 011 1v9a1 1 0 01-1 1H9a1 1 0 01-1-1V7zM14 4a1 1 0 011-1h2a1 1 0 011 1v12a1 1 0 01-1 1h-2a1 1 0 01-1-1V4z" />
                </svg>
              </button>
              <button 
                onClick={() => setIsScheduled(!isScheduled)}
                className={`p-2 hover:bg-gray-100 rounded-lg ${isScheduled ? 'bg-blue-50' : ''}`}
                title="Schedule post"
              >
                <svg className="w-6 h-6 text-gray-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z" clipRule="evenodd" />
                </svg>
              </button>
            </div>

            <Button 
              onClick={handleSubmit}
              isLoading={isSubmitting}
              disabled={!content.trim() && media.length === 0}
            >
              {isScheduled ? 'Schedule' : 'Post'}
            </Button>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={handleFileSelect}
            className="hidden"
          />
        </div>
      </Modal>
    </>
  );
};
