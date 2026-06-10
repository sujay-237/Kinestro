import { useEffect } from 'react';
import { useAudio } from '../hooks/useAudio';

export function AudioAnnouncer({ announcement, emergency }) {
  const { speak, playWarning } = useAudio();

  useEffect(() => {
    if (announcement && announcement.message) {
      speak(announcement.message);
    }
  }, [announcement, speak]);

  useEffect(() => {
    if (emergency) {
      playWarning();
      speak(`Emergency patient ${emergency.name}, token ${emergency.token}, has been prioritized.`);
    }
  }, [emergency, playWarning, speak]);

  return null;
}
