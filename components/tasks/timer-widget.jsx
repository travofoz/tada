"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PlayCircle, StopCircle, Clock } from 'lucide-react';
import { toast } from 'sonner';

export function Timer() {
  const [timer, setTimer] = useState(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTimer();
    const interval = setInterval(() => {
      if (timer) {
        updateElapsedTime();
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const fetchTimer = async () => {
    try {
      const response = await fetch('/api/time/timer');
      if (response.ok) {
        const data = await response.json();
        setTimer(data.timer);
        if (data.timer) {
          updateElapsedTime();
        }
      }
    } catch (error) {
      console.error('Error fetching timer:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateElapsedTime = () => {
    if (timer) {
      const start = new Date(timer.start_time);
      const now = new Date();
      setElapsedTime(Math.floor((now - start) / 1000));
    }
  };

  const handleStartTimer = async (taskId = null) => {
    try {
      const response = await fetch('/api/time/timer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          todoId: taskId,
          description: 'Manual timer start',
          hourlyRate: 0
        })
      });

      if (response.ok) {
        await fetchTimer();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to start timer');
      }
    } catch (error) {
      console.error('Error starting timer:', error);
    }
  };

  const handleStopTimer = async () => {
    try {
      const response = await fetch('/api/time/timer', {
        method: 'DELETE'
      });

      if (response.ok) {
        setTimer(null);
        setElapsedTime(0);
      }
    } catch (error) {
      console.error('Error stopping timer:', error);
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="w-5 h-5" />
            Timer
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div>Loading...</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Timer
        </CardTitle>
      </CardHeader>
      <CardContent>
        {timer ? (
          <div className="space-y-4">
            <div className="text-center">
              <div className="text-3xl font-mono font-bold">
                {formatTime(elapsedTime)}
              </div>
              <div className="text-sm text-gray-600 mt-2">
                {timer.description || 'Working...'}
              </div>
              {timer.hourly_rate > 0 && (
                <Badge variant="outline" className="mt-2">
                  ${timer.hourly_rate}/hr
                </Badge>
              )}
            </div>
            <Button 
              onClick={handleStopTimer}
              variant="destructive"
              className="w-full"
            >
              <StopCircle className="w-4 h-4 mr-2" />
              Stop Timer
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="text-center text-gray-500">
              No timer running
            </div>
            <Button 
              onClick={() => handleStartTimer()}
              className="w-full"
            >
              <PlayCircle className="w-4 h-4 mr-2" />
              Start Timer
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}