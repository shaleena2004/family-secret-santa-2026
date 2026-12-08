import { useEffect, useState } from 'react';
import { DEFAULT_EVENT_INFO, memberService } from '../services/memberService';

export function useEventInfo() {
  const [eventInfo, setEventInfo] = useState(DEFAULT_EVENT_INFO);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    memberService
      .getPublicEventInfo()
      .then((data) => {
        if (active && data) setEventInfo(data);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return { eventInfo, loading };
}
