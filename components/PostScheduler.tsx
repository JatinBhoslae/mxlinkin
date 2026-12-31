'use client'

import { useState } from 'react'
import { Calendar, Clock, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useToast } from '@/components/ui/Toast'

interface PostSchedulerProps {
  onSchedule: (date: Date, time: string) => Promise<void>
  isLoading?: boolean
}

export function PostScheduler({ onSchedule, isLoading = false }: PostSchedulerProps) {
  const { showToast } = useToast()
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [selectedTime, setSelectedTime] = useState<string>('09:00')
  const [isValidating, setIsValidating] = useState(false)

  // Get tomorrow as minimum date
  const getTomorrowDate = () => {
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    return tomorrow.toISOString().split('T')[0]
  }

  const minDate = getTomorrowDate()

  const handleSchedule = async () => {
    setIsValidating(true)

    try {
      if (!selectedDate) {
        showToast('Please select a date', 'error')
        return
      }

      if (!selectedTime) {
        showToast('Please select a time', 'error')
        return
      }

      const scheduledDateTime = new Date(`${selectedDate}T${selectedTime}`)
      const now = new Date()

      if (scheduledDateTime <= now) {
        showToast('Scheduled time must be in the future', 'error')
        return
      }

      // Check if more than 1 year in advance
      const oneYearFromNow = new Date()
      oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1)

      if (scheduledDateTime > oneYearFromNow) {
        showToast('Posts can be scheduled up to 1 year in advance', 'error')
        return
      }

      await onSchedule(scheduledDateTime, selectedTime)
      
      // Reset form
      setSelectedDate('')
      setSelectedTime('09:00')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Failed to schedule post', 'error')
    } finally {
      setIsValidating(false)
    }
  }

  // Calculate days remaining
  const calculateDaysRemaining = () => {
    if (!selectedDate) return null
    const selected = new Date(`${selectedDate}T00:00:00`)
    const now = new Date()
    const diff = selected.getTime() - now.getTime()
    const days = Math.ceil(diff / (1000 * 60 * 60 * 24))
    return days
  }

  const daysRemaining = calculateDaysRemaining()

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 max-w-md">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">Schedule Post</h3>

      <div className="space-y-4">
        {/* Date Picker */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Calendar className="inline-block h-4 w-4 mr-2" />
            Date
          </label>
          <input
            type="date"
            min={minDate}
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {selectedDate && daysRemaining !== null && (
            <p className="text-xs text-gray-500 mt-1">
              {daysRemaining === 0
                ? 'Today'
                : daysRemaining === 1
                ? 'Tomorrow'
                : `${daysRemaining} days from now`}
            </p>
          )}
        </div>

        {/* Time Picker */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <Clock className="inline-block h-4 w-4 mr-2" />
            Time
          </label>
          <input
            type="time"
            value={selectedTime}
            onChange={(e) => setSelectedTime(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <p className="text-xs text-gray-500 mt-1">
            {selectedTime} {selectedDate && `on ${new Date(`${selectedDate}T00:00:00`).toLocaleDateString()}`}
          </p>
        </div>

        {/* Info Box */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg flex gap-2">
          <AlertCircle className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
          <div className="text-xs text-blue-700">
            <p className="font-medium">Posts are published automatically at the scheduled time.</p>
            <p className="mt-1">Schedule up to 1 year in advance.</p>
          </div>
        </div>

        {/* Action Button */}
        <Button
          onClick={handleSchedule}
          disabled={isLoading || isValidating || !selectedDate}
          variant="primary"
          className="w-full"
        >
          {isLoading || isValidating ? 'Scheduling...' : 'Schedule Post'}
        </Button>
      </div>
    </div>
  )
}
