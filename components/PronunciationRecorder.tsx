'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/Toast';

interface PronunciationRecorderProps {
  userName?: string | null;
  currentAudioUrl?: string | null;
  onSuccess?: () => void;
}

export const PronunciationRecorder = ({
  userName = 'your name',
  currentAudioUrl,
  onSuccess,
}: PronunciationRecorderProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [playbackUrl, setPlaybackUrl] = useState<string | null>(currentAudioUrl || null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const { showToast } = useToast();

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        chunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        setPlaybackUrl(URL.createObjectURL(blob));
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Failed to access microphone:', error);
      showToast('Failed to access microphone. Please check permissions.', 'error');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const uploadPronunciation = async () => {
    if (!audioBlob && !currentAudioUrl) {
      showToast('Please record audio first', 'warning');
      return;
    }

    setIsProcessing(true);
    try {
      let base64Audio: string | undefined;

      if (audioBlob) {
        const reader = new FileReader();
        base64Audio = await new Promise((resolve) => {
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(audioBlob);
        });
      }

      const response = await fetch('/api/profile/pronunciation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBlob: base64Audio,
          audioUrl: currentAudioUrl,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to upload pronunciation');
      }

      const data = await response.json();
      showToast('Pronunciation saved successfully!', 'success');
      setAudioBlob(null);
      onSuccess?.();
    } catch (error) {
      console.error('Upload error:', error);
      showToast('Failed to upload pronunciation', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  const deletePronunciation = async () => {
    setIsProcessing(true);
    try {
      const response = await fetch('/api/profile/pronunciation', {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete pronunciation');
      }

      setPlaybackUrl(null);
      setAudioBlob(null);
      showToast('Pronunciation deleted', 'success');
      onSuccess?.();
    } catch (error) {
      console.error('Delete error:', error);
      showToast('Failed to delete pronunciation', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="p-6 border rounded-lg bg-white space-y-4">
      <div>
        <h3 className="text-lg font-semibold mb-2">Pronunciation</h3>
        <p className="text-sm text-gray-600">
          Help others pronounce your name correctly
        </p>
      </div>

      {playbackUrl && (
        <div className="flex items-center gap-2 p-3 bg-blue-50 rounded-lg">
          <span className="text-sm font-medium">📢 Recording saved</span>
          <audio
            controls
            src={playbackUrl}
            className="flex-1 h-8"
          />
        </div>
      )}

      <div className="flex gap-2">
        {!isRecording ? (
          <Button
            onClick={startRecording}
            disabled={isProcessing}
            variant="outline"
          >
            🎤 Record Pronunciation
          </Button>
        ) : (
          <Button
            onClick={stopRecording}
            variant="outline"
            className="bg-red-50 text-red-600 hover:bg-red-100"
          >
            ⏹️ Stop Recording
          </Button>
        )}

        {audioBlob && (
          <Button
            onClick={uploadPronunciation}
            disabled={isProcessing}
            variant="primary"
          >
            {isProcessing ? '⏳ Uploading...' : '✓ Save Pronunciation'}
          </Button>
        )}

        {playbackUrl && !audioBlob && (
          <Button
            onClick={deletePronunciation}
            disabled={isProcessing}
            variant="outline"
            className="text-red-600 hover:bg-red-50"
          >
            🗑️ Delete
          </Button>
        )}
      </div>

      <div className="text-xs text-gray-500">
        <p>💡 Tips:</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Speak clearly and naturally</li>
          <li>Record in a quiet environment</li>
          <li>Keep it under 10 seconds</li>
        </ul>
      </div>
    </div>
  );
};
