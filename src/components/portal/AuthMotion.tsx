import { useEffect, useRef } from 'react';
import { playHeroVideo } from '../../lib/hero-video';

/** The picture is this frame of the home page video, so the video takes over from it without a visible change. */
const START = 4.02;

/** The home page video behind the title. */
export default function AuthMotion() {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => playHeroVideo(video.current!, START), []);
  return (
    <div className="mp-auth-view" aria-hidden="true">
      <div className="mp-auth-frame">
        <img src="/enterprise/portal.webp" alt="" width="1240" height="930" />
        <video ref={video} muted loop playsInline disablePictureInPicture preload="none" tabIndex={-1} />
      </div>
    </div>
  );
}
