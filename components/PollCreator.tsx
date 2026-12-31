/**
 * Poll Creator Component
 * Quick poll creation in post composition
 */

'use client';

import { useState } from 'react';
import { useCreatePoll } from '@/hooks/usePoll';

interface PollCreatorProps {
  postId: string;
  onPollCreated?: (poll: any) => void;
  onCancel?: () => void;
}

export function PollCreator({ postId, onPollCreated, onCancel }: PollCreatorProps) {
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [duration, setDuration] = useState<number>(24); // 24 hours default
  const [showDuration, setShowDuration] = useState(false);
  const { createPoll, loading, error } = useCreatePoll();

  const handleOptionChange = (index: number, value: string) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const handleAddOption = () => {
    if (options.length < 10) {
      setOptions([...options, '']);
    }
  };

  const handleRemoveOption = (index: number) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!question.trim()) {
      alert('Please enter a poll question');
      return;
    }

    const filledOptions = options.filter((opt) => opt.trim());
    if (filledOptions.length < 2) {
      alert('Poll must have at least 2 options');
      return;
    }

    try {
      const poll = await createPoll({
        postId,
        question,
        options: filledOptions,
        duration: duration * 60, // Convert to minutes
      });

      onPollCreated?.(poll);
      // Reset form
      setQuestion('');
      setOptions(['', '']);
      setDuration(24);
    } catch (err) {
      console.error('Failed to create poll:', err);
    }
  };

  const filledOptionsCount = options.filter((opt) => opt.trim()).length;
  const isValid =
    question.trim().length > 0 && filledOptionsCount >= 2;

  return (
    <div className="bg-gray-50 dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 p-4 mb-4">
      <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Create a Poll</h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Question Input */}
        <div>
          <input
            type="text"
            placeholder="Ask a question..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={200}
            className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
            {question.length}/200
          </p>
        </div>

        {/* Options */}
        <div className="space-y-2">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Options</p>
          {options.map((option, index) => (
            <div key={index} className="flex gap-2">
              <input
                type="text"
                placeholder={`Option ${index + 1}`}
                value={option}
                onChange={(e) => handleOptionChange(index, e.target.value)}
                maxLength={100}
                className="flex-1 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              {options.length > 2 && (
                <button
                  type="button"
                  onClick={() => handleRemoveOption(index)}
                  className="px-3 py-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                >
                  Remove
                </button>
              )}
            </div>
          ))}

          {options.length < 10 && (
            <button
              type="button"
              onClick={handleAddOption}
              className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
            >
              + Add option
            </button>
          )}
        </div>

        {/* Duration */}
        <div>
          <button
            type="button"
            onClick={() => setShowDuration(!showDuration)}
            className="text-sm text-gray-600 dark:text-gray-400 hover:underline"
          >
            {showDuration ? 'Hide' : 'Set'} poll duration
          </button>

          {showDuration && (
            <div className="mt-2 space-y-2">
              <label className="text-sm text-gray-700 dark:text-gray-300">
                Duration: {duration} hours
              </label>
              <select
                value={duration}
                onChange={(e) => setDuration(parseInt(e.target.value))}
                className="w-full px-4 py-2 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={1}>1 hour</option>
                <option value={24}>1 day</option>
                <option value={168}>1 week</option>
                <option value={720}>1 month</option>
              </select>
            </div>
          )}
        </div>

        {/* Error Message */}
        {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <button
            type="submit"
            disabled={!isValid || loading}
            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
          >
            {loading ? 'Creating...' : 'Create Poll'}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-white rounded-lg hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors font-medium"
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
}
