/**
 * Survey Creation Page
 * /surveys/create
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateSurvey, useSurveyQuestions } from '@/hooks/useSurvey';
import type { SurveyQuestionType } from '@prisma/client';

export default function CreateSurveyPage() {
  const router = useRouter();
  const { createSurvey, loading: surveyLoading } = useCreateSurvey();
  
  const [surveyId, setSurveyId] = useState<string | null>(null);
  const [step, setStep] = useState<'details' | 'questions'>('details');
  
  // Survey details
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [accessType, setAccessType] = useState<'PUBLIC' | 'PRIVATE' | 'CONNECTIONS_ONLY'>('PUBLIC');
  const [allowAnonymous, setAllowAnonymous] = useState(false);
  const [showProgressBar, setShowProgressBar] = useState(true);
  const [thankYouMessage, setThankYouMessage] = useState('Thank you for completing this survey!');
  
  // Questions
  const [questions, setQuestions] = useState<any[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState<any | null>(null);

  const handleCreateSurvey = async () => {
    if (!title.trim()) {
      alert('Please enter a survey title');
      return;
    }

    try {
      const survey = await createSurvey({
        title,
        description,
        accessType,
        allowAnonymous,
        showProgressBar,
        thankYouMessage,
      });

      setSurveyId(survey.id);
      setStep('questions');
    } catch (error) {
      console.error('Error creating survey:', error);
      alert('Failed to create survey');
    }
  };

  const handleAddQuestion = () => {
    setCurrentQuestion({
      questionType: 'MULTIPLE_CHOICE',
      questionText: '',
      description: '',
      order: questions.length,
      isRequired: true,
      options: [
        { optionText: '', order: 0 },
        { optionText: '', order: 1 },
      ],
    });
  };

  const handleSaveQuestion = async () => {
    if (!surveyId || !currentQuestion) return;

    if (!currentQuestion.questionText.trim()) {
      alert('Please enter a question');
      return;
    }

    try {
      const response = await fetch(`/api/surveys/${surveyId}/questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(currentQuestion),
      });

      if (!response.ok) {
        throw new Error('Failed to add question');
      }

      const result = await response.json();
      setQuestions([...questions, result.question]);
      setCurrentQuestion(null);
    } catch (error) {
      console.error('Error adding question:', error);
      alert('Failed to add question');
    }
  };

  const handlePublish = async () => {
    if (!surveyId) return;

    if (questions.length === 0) {
      alert('Please add at least one question before publishing');
      return;
    }

    try {
      const response = await fetch(`/api/surveys/${surveyId}/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'publish' }),
      });

      if (!response.ok) {
        throw new Error('Failed to publish survey');
      }

      alert('Survey published successfully!');
      router.push(`/surveys/${surveyId}/take`);
    } catch (error) {
      console.error('Error publishing survey:', error);
      alert('Failed to publish survey');
    }
  };

  if (step === 'details') {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-3xl font-bold mb-8">Create New Survey</h1>

        <div className="bg-white rounded-lg shadow p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Survey Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Enter survey title"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Describe your survey..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Who can respond?
            </label>
            <select
              value={accessType}
              onChange={(e) => setAccessType(e.target.value as any)}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="PUBLIC">Anyone with the link</option>
              <option value="CONNECTIONS_ONLY">My connections only</option>
              <option value="PRIVATE">Invited users only</option>
            </select>
          </div>

          <div className="flex items-center space-x-4">
            <label className="flex items-center">
              <input
                type="checkbox"
                checked={allowAnonymous}
                onChange={(e) => setAllowAnonymous(e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Allow anonymous responses</span>
            </label>

            <label className="flex items-center">
              <input
                type="checkbox"
                checked={showProgressBar}
                onChange={(e) => setShowProgressBar(e.target.checked)}
                className="mr-2"
              />
              <span className="text-sm text-gray-700">Show progress bar</span>
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Thank You Message
            </label>
            <textarea
              value={thankYouMessage}
              onChange={(e) => setThankYouMessage(e.target.value)}
              rows={3}
              className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end space-x-4">
            <button
              onClick={() => router.back()}
              className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateSurvey}
              disabled={surveyLoading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {surveyLoading ? 'Creating...' : 'Continue to Questions'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="text-gray-600">{questions.length} questions</p>
        </div>
        <div className="flex space-x-4">
          <button
            onClick={() => router.push(`/surveys/${surveyId}/take`)}
            className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
          >
            Preview
          </button>
          <button
            onClick={handlePublish}
            className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Publish Survey
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-6">
        {/* Questions List */}
        <div className="col-span-1">
          <div className="bg-white rounded-lg shadow p-4">
            <h2 className="font-semibold mb-4">Questions</h2>
            <div className="space-y-2">
              {questions.map((q, index) => (
                <div
                  key={q.id}
                  className="p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <div className="text-sm font-medium">Question {index + 1}</div>
                  <div className="text-sm text-gray-600 truncate">{q.questionText}</div>
                </div>
              ))}
            </div>
            <button
              onClick={handleAddQuestion}
              className="w-full mt-4 px-4 py-2 border-2 border-dashed border-gray-300 rounded-lg text-gray-600 hover:border-blue-500 hover:text-blue-500"
            >
              + Add Question
            </button>
          </div>
        </div>

        {/* Question Editor */}
        <div className="col-span-2">
          {currentQuestion ? (
            <QuestionEditor
              question={currentQuestion}
              onChange={setCurrentQuestion}
              onSave={handleSaveQuestion}
              onCancel={() => setCurrentQuestion(null)}
            />
          ) : (
            <div className="bg-white rounded-lg shadow p-12 text-center">
              <p className="text-gray-500 mb-4">No question selected</p>
              <button
                onClick={handleAddQuestion}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Add Your First Question
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// Question Editor Component
function QuestionEditor({
  question,
  onChange,
  onSave,
  onCancel,
}: {
  question: any;
  onChange: (q: any) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const questionTypes: { value: SurveyQuestionType; label: string }[] = [
    { value: 'MULTIPLE_CHOICE', label: 'Multiple Choice' },
    { value: 'CHECKBOXES', label: 'Checkboxes' },
    { value: 'DROPDOWN', label: 'Dropdown' },
    { value: 'SHORT_TEXT', label: 'Short Text' },
    { value: 'LONG_TEXT', label: 'Long Text' },
    { value: 'NUMBER', label: 'Number' },
    { value: 'EMAIL', label: 'Email' },
    { value: 'RATING', label: 'Rating (Stars)' },
    { value: 'SCALE', label: 'Linear Scale' },
    { value: 'YES_NO', label: 'Yes/No' },
    { value: 'DATE', label: 'Date' },
  ];

  const needsOptions = ['MULTIPLE_CHOICE', 'CHECKBOXES', 'DROPDOWN'].includes(question.questionType);

  const addOption = () => {
    onChange({
      ...question,
      options: [
        ...question.options,
        { optionText: '', order: question.options.length },
      ],
    });
  };

  const updateOption = (index: number, text: string) => {
    const newOptions = [...question.options];
    newOptions[index] = { ...newOptions[index], optionText: text };
    onChange({ ...question, options: newOptions });
  };

  const removeOption = (index: number) => {
    const newOptions = question.options.filter((_: any, i: number) => i !== index);
    onChange({ ...question, options: newOptions });
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-6">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Question Type
        </label>
        <select
          value={question.questionType}
          onChange={(e) => onChange({ ...question, questionType: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-4 py-2"
        >
          {questionTypes.map((type) => (
            <option key={type.value} value={type.value}>
              {type.label}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Question *
        </label>
        <input
          type="text"
          value={question.questionText}
          onChange={(e) => onChange({ ...question, questionText: e.target.value })}
          className="w-full border border-gray-300 rounded-lg px-4 py-2"
          placeholder="Enter your question"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Description (optional)
        </label>
        <textarea
          value={question.description || ''}
          onChange={(e) => onChange({ ...question, description: e.target.value })}
          rows={2}
          className="w-full border border-gray-300 rounded-lg px-4 py-2"
          placeholder="Add helpful text or instructions"
        />
      </div>

      {needsOptions && (
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Options
          </label>
          <div className="space-y-2">
            {question.options.map((option: any, index: number) => (
              <div key={index} className="flex items-center space-x-2">
                <input
                  type="text"
                  value={option.optionText}
                  onChange={(e) => updateOption(index, e.target.value)}
                  className="flex-1 border border-gray-300 rounded-lg px-4 py-2"
                  placeholder={`Option ${index + 1}`}
                />
                {question.options.length > 2 && (
                  <button
                    onClick={() => removeOption(index)}
                    className="text-red-500 hover:text-red-700"
                  >
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <button
            onClick={addOption}
            className="mt-2 text-blue-600 hover:text-blue-700 text-sm"
          >
            + Add Option
          </button>
        </div>
      )}

      <div className="flex items-center">
        <input
          type="checkbox"
          checked={question.isRequired}
          onChange={(e) => onChange({ ...question, isRequired: e.target.checked })}
          className="mr-2"
        />
        <span className="text-sm text-gray-700">Required question</span>
      </div>

      <div className="flex justify-end space-x-4">
        <button
          onClick={onCancel}
          className="px-6 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          onClick={onSave}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          Save Question
        </button>
      </div>
    </div>
  );
}
