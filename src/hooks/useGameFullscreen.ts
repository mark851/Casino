import { useCallback, useEffect, useState, type RefObject } from 'react';
import { enableAutoRotateMode } from '../utils/orientation';

export function useGameFullscreen(containerRef: RefObject<HTMLElement | null>) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const onChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      enableAutoRotateMode();
      window.dispatchEvent(new Event('resize'));
    };
    document.addEventListener('fullscreenchange', onChange);
    window.addEventListener('orientationchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      window.removeEventListener('orientationchange', onChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
        setIsFullscreen(true);
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    } finally {
      enableAutoRotateMode();
    }
  }, [containerRef]);

  return { isFullscreen, toggleFullscreen };
}
