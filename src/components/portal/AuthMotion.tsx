import { useEffect, useRef, useState } from 'react';

/** The picture is this frame of the home page video, so the video takes over from it without a visible change. */
const START = 4.02;

/** The home page video behind the title. The picture stays until it plays, and for anyone who asked for less motion or less data. */
export default function AuthMotion() {
  const box = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [wanted, setWanted] = useState(false);
  const [shown, setShown] = useState(false);

  // The form comes first: nothing is requested until the page has loaded and is idle.
  useEffect(() => {
    const less = matchMedia('(prefers-reduced-motion: reduce)');
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      if (less.matches || saving) { setWanted(false); setShown(false); }
      else timer = setTimeout(() => setWanted(true), 300);
    };
    if (document.readyState === 'complete') update();
    else addEventListener('load', update, { once: true });
    less.addEventListener('change', update);
    return () => { clearTimeout(timer); removeEventListener('load', update); less.removeEventListener('change', update); };
  }, []);

  // Downloaded and played only while the picture is on the screen.
  useEffect(() => {
    const player = video.current;
    if (!wanted || !player || !box.current) return;
    player.muted = true;
    let visible = false;
    const run = () => {
      if (!visible || document.hidden) return player.pause();
      if (player.preload === 'none') { player.preload = 'auto'; player.load(); }
      // Refused, such as in a phone's low power mode: the picture stays.
      player.play().catch(() => {});
    };
    const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; run(); });
    watch.observe(box.current);
    document.addEventListener('visibilitychange', run);
    return () => { watch.disconnect(); document.removeEventListener('visibilitychange', run); };
  }, [wanted]);

  const reveal = () => { if (video.current && !video.current.paused && !video.current.seeking) setShown(true); };
  return (
    <div className="mp-auth-view" ref={box} aria-hidden="true">
      <div className="mp-auth-frame">
        <img src="/enterprise/portal.webp" alt="" width="1240" height="930" />
        {wanted && (
          <video ref={video} data-shown={shown || undefined} muted loop playsInline disablePictureInPicture preload="none" tabIndex={-1}
            onLoadedMetadata={event => { event.currentTarget.currentTime = START; }} onPlaying={reveal} onSeeked={reveal}>
            <source src="/hero-bg.webm" type="video/webm" />
            <source src="/hero-bg.mp4" type="video/mp4" />
          </video>
        )}
      </div>
    </div>
  );
}
