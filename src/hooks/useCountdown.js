import { useEffect, useState } from 'react';

function computeCountdown(targetIso) {
  if (!targetIso) {
    return { isValid: false, isPast: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const targetMs = new Date(targetIso).getTime();
  if (Number.isNaN(targetMs)) {
    return { isValid: false, isPast: false, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }
  const diff = targetMs - Date.now();
  if (diff <= 0) {
    return { isValid: true, isPast: true, days: 0, hours: 0, minutes: 0, seconds: 0 };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { isValid: true, isPast: false, days, hours, minutes, seconds };
}

export function useCountdown(targetIso) {
  const [state, setState] = useState(() => computeCountdown(targetIso));

  useEffect(() => {
    setState(computeCountdown(targetIso));
    const timer = setInterval(() => {
      setState(computeCountdown(targetIso));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetIso]);

  return state;
}
