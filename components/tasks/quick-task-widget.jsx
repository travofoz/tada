"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Plus, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

/**
 * Quick task creation widget with form validation and feedback
 * @returns {JSX.Element} Quick task widget component
 */
export function QuickTaskWidget({ labelClassName = '' }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState('medium');
  const [feedback, setFeedback] = useState({ type: null, message: '' });

  /**
   * Handle task creation with validation and error handling
   * @returns {Promise<void>}
   */
  const handleCreateTask = async () => {
    if (!title.trim()) {
      setFeedback({ type: 'error', message: 'Please enter a task title' });
      return;
    }

    setIsLoading(true);
    setFeedback({ type: null, message: '' });

    try {
      const response = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          priority,
          status: 'pending'
        })
      });

      if (response.ok) {
        const result = await response.json();
        setFeedback({ type: 'success', message: 'Task created successfully!' });

        // Clear form and close modal after a brief success display
        setTimeout(() => {
          setTitle('');
          setPriority('medium');
          setFeedback({ type: null, message: '' });
          setIsOpen(false);

          // Trigger refresh of task data elsewhere
          window.dispatchEvent(new CustomEvent('taskCreated', { detail: result }));
        }, 1500);
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        setFeedback({
          type: 'error',
          message: errorData.error || `Failed to create task (${response.status})`
        });
      }
    } catch (error) {
      console.error('Error creating quick task:', error);
      setFeedback({
        type: 'error',
        message: 'Network error. Please check your connection and try again.'
      });
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Handle Enter key press to submit form
   * @param {KeyboardEvent} e - Keyboard event
   */
  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleCreateTask();
    }
  };

  /**
   * Handle form cancellation and cleanup
   */
  const handleCancel = () => {
    setTitle('');
    setPriority('medium');
    setFeedback({ type: null, message: '' });
    setIsOpen(false);
  };

  /**
   * Handle popover open/close state changes
   * @param {boolean} open - Whether popover is open
   */
  const handleOpenChange = (open) => {
    if (!open) {
      handleCancel();
    } else {
      setIsOpen(open);
    }
  };

  return (
    <Popover open={isOpen} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8" aria-label="Create quick task">
          <Plus className="h-4 w-4 mr-1" />
          <span className={labelClassName}>Quick Task</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[calc(100vw-1rem)] sm:w-80" align="end">
        <div className="space-y-3">
          <h4 className="font-medium text-sm">Create Quick Task</h4>

          {/* Feedback Display */}
          {feedback.message && (
            <div className={`flex items-center gap-2 p-2 rounded-md text-sm ${
              feedback.type === 'success'
                ? 'bg-green-50 text-green-700 border border-green-200'
                : 'bg-red-50 text-red-700 border border-red-200'
            }`}>
              {feedback.type === 'success' ? (
                <CheckCircle className="h-4 w-4" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          <div className="space-y-2">
            <Input
              placeholder="What needs to be done?"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                // Clear any previous error feedback when user starts typing
                if (feedback.type === 'error') {
                  setFeedback({ type: null, message: '' });
                }
              }}
              onKeyPress={handleKeyPress}
              autoFocus
              disabled={isLoading}
            />
            <Select value={priority} onValueChange={setPriority} disabled={isLoading}>
              <SelectTrigger className="h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low Priority</SelectItem>
                <SelectItem value="medium">Medium Priority</SelectItem>
                <SelectItem value="high">High Priority</SelectItem>
                <SelectItem value="urgent">Urgent</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={handleCancel}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={handleCreateTask}
              disabled={!title.trim() || isLoading || feedback.type === 'success'}
            >
              {isLoading ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin mr-1" />
                  Creating...
                </>
              ) : feedback.type === 'success' ? (
                <>
                  <CheckCircle className="h-3 w-3 mr-1" />
                  Created!
                </>
              ) : (
                <>
                  <Plus className="h-3 w-3 mr-1" />
                  Create
                </>
              )}
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}