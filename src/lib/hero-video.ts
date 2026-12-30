/**
 * Plays the home page video over its picture, on the home page and the sign-in pages.
 * The page comes first: nothing is requested until it has loaded. The picture stays for anyone who asked
 * for less motion or less data. Playing stops while the video is off the screen.
 * Returns the clean-up.
 */
export function playHeroVideo(player: HTMLVideoElement, start = 0): () => void {
  const less = matchMedia('(prefers-reduced-motion: reduce)');
  const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  let timer: ReturnType<typeof setTimeout>;
  let ready = false;
  let visible = false;
  player.muted = true;

  const run = () => {
    if (!ready || !visible || document.hidden) return player.pause();
    if (!player.src) {
      player.src = matchMedia('(max-width: 900px)').matches ? '/hero-bg-s.mp4' : '/hero-bg.mp4';
      player.preload = 'auto';
    }
    // Refused, such as in a phone's low power mode: the picture stays until the next touch.
    player.play().catch(() => {});
  };
  const update = () => {
    clearTimeout(timer);
    ready = false;
    if (less.matches || saving) { player.removeAttribute('data-shown'); player.pause(); }
    else timer = setTimeout(() => { ready = true; run(); }, 300);
  };
  const seek = () => { if (start) player.currentTime = start; };
  const reveal = () => { if (ready && !player.paused && !player.seeking) player.setAttribute('data-shown', ''); };
  const touch = () => { if (player.paused) run(); };

  const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
  watch.observe(player);
  player.addEventListener('loadedmetadata', seek);
  player.addEventListener('playing', reveal);
  player.addEventListener('seeked', reveal);
  document.addEventListener('visibilitychange', run);
  document.addEventListener('touchend', touch, { passive: true });
  less.addEventListener('change', update);
  if (document.readyState === 'complete') update();
  else addEventListener('load', update, { once: true });

  return () => {
    clearTimeout(timer);
    watch.disconnect();
    player.removeEventListener('loadedmetadata', seek);
    player.removeEventListener('playing', reveal);
    player.removeEventListener('seeked', reveal);
    document.removeEventListener('visibilitychange', run);
    document.removeEventListener('touchend', touch);
    less.removeEventListener('change', update);
    removeEventListener('load', update);
  };
}
