import { useState, useEffect } from "react";
import { Clock } from "lucide-react";

interface TimerProps {
  initialTime: number; // seconds
  onTimeUp: () => void;
  onTimeUpdate: (timeRemaining: number) => void;
}

export function Timer({ initialTime, onTimeUp, onTimeUpdate }: TimerProps) {
  const [timeRemaining, setTimeRemaining] = useState(initialTime);

  useEffect(() => {
    setTimeRemaining(initialTime);
  }, [initialTime]);

  useEffect(() => {
    if (timeRemaining <= 0) {
      onTimeUp();
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining(prev => {
        const newTime = prev - 1;
        onTimeUpdate(newTime);
        
        if (newTime <= 0) {
          clearInterval(timer);
          onTimeUp();
          return 0;
        }
        
        return newTime;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, onTimeUp, onTimeUpdate]);

  const formatTime = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes.toString().padStart(2, '0')}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const isLowTime = timeRemaining <= 120; // Last 2 minutes

  return (
    <div className={`flex items-center border rounded-lg px-4 py-2 ${
      isLowTime 
        ? "bg-red-50 border-red-200" 
        : "bg-red-50 border-red-200"
    }`}>
      <Clock className={`mr-2 ${isLowTime ? "text-red-600" : "text-red-500"}`} size={16} />
      <span className={`font-mono font-semibold ${
        isLowTime ? "text-red-700" : "text-red-600"
      }`}>
        {formatTime(timeRemaining)}
      </span>
    </div>
  );
}
