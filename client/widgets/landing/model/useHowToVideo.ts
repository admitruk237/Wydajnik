import { useEffect, useRef, type RefObject } from 'react';
import { HOW_TO_VIDEO_VISIBLE_RATIO } from './constants';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

interface UseHowToVideoResult {
  videoRef: RefObject<HTMLVideoElement | null>;
}

export function useHowToVideo(): UseHowToVideoResult {
  const videoRef = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      },
      { threshold: HOW_TO_VIDEO_VISIBLE_RATIO },
    );
    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return { videoRef };
}
