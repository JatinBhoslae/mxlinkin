// Pronunciation Audio Component
'use client';

import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

interface PronunciationAudioProps {
  userId: string;
  userName: string;
  existingAudioUrl?: string;
  isOwnProfile?: boolean;
}

export default function PronunciationAudio({
  userName,
  existingAudioUrl,
  isOwnProfile,
}: PronunciationAudioProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState(existingAudioUrl || '');
  const [isUploading, setIsUploading] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const { showToast } = useToast();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (e) => {
        chunksRef.current.push(e.data);
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        await uploadAudio(blob);
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setIsRecording(true);
      showToast('Recording started...', 'info');
    } catch {
      showToast('Failed to access microphone', 'error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const uploadAudio = async (blob: Blob) => {
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('audio', blob);

      const res = await fetch('/api/profile/pronunciation/audio', {
        method: 'POST',
        body: formData,
      });

      if (!res.ok) throw new Error('Failed to upload audio');

      const data = await res.json();
      setAudioUrl(data.audioUrl);
      showToast('Pronunciation recorded successfully!', 'success');
    } catch {
      showToast('Failed to upload pronunciation', 'error');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async () => {
    try {
      await fetch('/api/profile/pronunciation/audio', { method: 'DELETE' });
      setAudioUrl('');
      showToast('Pronunciation deleted', 'success');
    } catch {
      showToast('Failed to delete pronunciation', 'error');
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div>
        <h4 className="font-medium">How to pronounce {userName}</h4>
        {audioUrl && (
          <p className="text-sm text-gray-600">Click to hear pronunciation</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {audioUrl && (
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                const audio = new Audio(audioUrl);
                audio.play();
              }}
              className="p-2 rounded-full bg-blue-100 hover:bg-blue-200 text-blue-600"
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M6.3 2.841A1.5 1.5 0 004 4.11V15.89a1.5 1.5 0 002.3 1.269l9.344-5.89a1.5 1.5 0 000-2.538L6.3 2.84z" />
              </svg>
            </button>
            {isOwnProfile && (
              <Button
                size="sm"
                variant="ghost"
                onClick={handleDelete}
              >
                Delete
              </Button>
            )}
          </div>
        )}

        {isOwnProfile && (
          <Button
            size="sm"
            variant={isRecording ? 'danger' : 'primary'}
            onClick={isRecording ? stopRecording : startRecording}
            disabled={isUploading}
          >
            {isRecording ? (
              <>
                <span className="animate-pulse mr-2">●</span>
                Stop Recording
              </>
            ) : audioUrl ? (
              'Re-record'
            ) : (
              '🎤 Record'
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
