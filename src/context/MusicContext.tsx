"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

const YT_VIDEO_ID = "pFUiyVhEX1Y";
const MUTE_KEY = "castoria-music-muted";

type YtPlayer = {
  playVideo: () => void;
  mute: () => void;
  unMute: () => void;
  isMuted: () => boolean;
  destroy: () => void;
};

type YtNamespace = {
  Player: new (
    el: HTMLElement | string,
    opts: {
      videoId: string;
      width?: number | string;
      height?: number | string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (e: { target: YtPlayer }) => void;
        onStateChange?: (e: { data: number; target: YtPlayer }) => void;
      };
    },
  ) => YtPlayer;
  PlayerState: { ENDED: number; PLAYING: number };
};

declare global {
  interface Window {
    YT?: YtNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

interface MusicContextValue {
  muted: boolean;
  ready: boolean;
  toggleMute: () => void;
}

const MusicContext = createContext<MusicContextValue | null>(null);

function readStoredMute(): boolean {
  if (typeof window === "undefined") return true;
  try {
    const v = localStorage.getItem(MUTE_KEY);
    if (v == null) return true; // start muted until user chooses sound
    return v === "1";
  } catch {
    return true;
  }
}

function loadYoutubeApi(): Promise<YtNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("no window"));
  }
  if (window.YT?.Player) return Promise.resolve(window.YT);

  return new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    if (!document.getElementById("youtube-iframe-api")) {
      const tag = document.createElement("script");
      tag.id = "youtube-iframe-api";
      tag.src = "https://www.youtube.com/iframe_api";
      document.head.appendChild(tag);
    }
    // If script already loaded between checks
    const poll = window.setInterval(() => {
      if (window.YT?.Player) {
        window.clearInterval(poll);
        resolve(window.YT);
      }
    }, 50);
  });
}

export function MusicProvider({ children }: { children: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YtPlayer | null>(null);
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    setMuted(readStoredMute());
  }, []);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    loadYoutubeApi().then((YT) => {
      if (cancelled || !hostRef.current) return;
      const startMuted = readStoredMute();
      playerRef.current = new YT.Player(hostRef.current, {
        videoId: YT_VIDEO_ID,
        width: 0,
        height: 0,
        playerVars: {
          autoplay: 1,
          mute: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          loop: 1,
          playlist: YT_VIDEO_ID,
        },
        events: {
          onReady: (e) => {
            if (cancelled) return;
            e.target.mute();
            e.target.playVideo();
            if (!startMuted) {
              // Still need a user gesture to unmute — stay muted until toggle
              setMuted(true);
            }
            setReady(true);
          },
          onStateChange: (e) => {
            // Restart if ended (loop backup)
            if (e.data === YT.PlayerState.ENDED) {
              e.target.playVideo();
            }
          },
        },
      });
    });

    return () => {
      cancelled = true;
      try {
        playerRef.current?.destroy();
      } catch {
        /* ignore */
      }
      playerRef.current = null;
    };
  }, []);

  const toggleMute = useCallback(() => {
    const player = playerRef.current;
    setMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MUTE_KEY, next ? "1" : "0");
      } catch {
        /* ignore */
      }
      if (player) {
        player.playVideo();
        if (next) player.mute();
        else player.unMute();
      }
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ muted, ready, toggleMute }),
    [muted, ready, toggleMute],
  );

  return (
    <MusicContext.Provider value={value}>
      {children}
      {/* Off-screen YouTube host — required for iframe API */}
      <div
        className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0"
        aria-hidden
      >
        <div ref={hostRef} id="castoria-bg-music" />
      </div>
    </MusicContext.Provider>
  );
}

export function useMusic() {
  const ctx = useContext(MusicContext);
  if (!ctx) {
    throw new Error("useMusic must be used within MusicProvider");
  }
  return ctx;
}

/** Safe hook when provider may be absent (admin / walk). */
export function useMusicOptional() {
  return useContext(MusicContext);
}
