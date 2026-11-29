export function enableAutoRotateMode(): void {
  if (typeof window === 'undefined') return;
  try {
    const orientationApi = window.screen?.orientation as
      | (ScreenOrientation & { unlock?: () => void })
      | undefined;
    if (orientationApi && typeof orientationApi.unlock === 'function') {
      orientationApi.unlock();
    }
  } catch {
    // Ignore when browser or iframe restricts Screen Orientation API
  }
}

export function initAutoRotateRuntime(): () => void {
  if (typeof window === 'undefined') return () => {};

  enableAutoRotateMode();

  const updateViewportMetrics = () => {
    const h = window.innerHeight || document.documentElement.clientHeight || 0;
    const w = window.innerWidth || document.documentElement.clientWidth || 0;
    if (h > 0) {
      document.documentElement.style.setProperty('--app-vh', `${h * 0.01}px`);
    }
    document.documentElement.dataset.orientation = w >= h ? 'landscape' : 'portrait';
  };

  let settleTimer: number | undefined;
  const handleOrientationChange = () => {
    enableAutoRotateMode();
    updateViewportMetrics();
    window.dispatchEvent(new Event('resize'));
    if (settleTimer) window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => {
      updateViewportMetrics();
      window.dispatchEvent(new Event('resize'));
    }, 180);
  };

  updateViewportMetrics();
  window.addEventListener('orientationchange', handleOrientationChange);
  window.addEventListener('resize', updateViewportMetrics);
  const screenOrientation = window.screen?.orientation;
  screenOrientation?.addEventListener?.('change', handleOrientationChange);

  return () => {
    if (settleTimer) window.clearTimeout(settleTimer);
    window.removeEventListener('orientationchange', handleOrientationChange);
    window.removeEventListener('resize', updateViewportMetrics);
    screenOrientation?.removeEventListener?.('change', handleOrientationChange);
  };
}
