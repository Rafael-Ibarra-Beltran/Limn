import { useRef, useState, useCallback, useEffect } from 'react';

export type AudioControls = {
  audioRef: React.RefObject<HTMLAudioElement>;
  playing: boolean;
  duration: number;
  playbackRate: number;
  play: () => void;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  setPlaybackRate: (rate: number) => void;
};

export function useAudio(src: string): AudioControls {
  const audioRef = useRef<HTMLAudioElement>(null!);
  if (!audioRef.current) {
    audioRef.current = new Audio();
  }

  const [playing, setPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [playbackRate, setPlaybackRateState] = useState(1);

  useEffect(() => {
    const audio = audioRef.current;
    audio.src = src;
    audio.load();

    // Los MP3 de edge-tts no traen header de duración: el navegador reporta
    // duration=Infinity y el rango seekable queda vacío, así que cualquier
    // asignación a currentTime se recorta a 0 (el seek "vuelve al inicio").
    // Workaround estándar: saltar a un tiempo enorme para forzar el cálculo
    // de la duración real y volver a 0 cuando llegue el durationchange finito.
    let probing = false;
    const onLoadedMetadata = () => {
      if (audio.duration === Infinity) {
        probing = true;
        audio.currentTime = 1e7;
      }
    };
    const onDurationChange = () => {
      if (probing && Number.isFinite(audio.duration)) {
        probing = false;
        audio.currentTime = 0;
      }
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0);
    };
    const onEnded = () => setPlaying(false);
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);

    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('durationchange', onDurationChange);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('play', onPlay);

    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('durationchange', onDurationChange);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('play', onPlay);
    };
  }, [src]);

  const play = useCallback(() => {
    audioRef.current?.play().catch(() => {});
  }, []);

  const pause = useCallback(() => {
    audioRef.current?.pause();
  }, []);

  const stop = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
  }, []);

  const seek = useCallback((time: number) => {
    const audio = audioRef.current;
    if (!audio) return;
    // Con duración conocida, recortar al rango válido para que el navegador no lo rechace.
    const max = Number.isFinite(audio.duration) ? Math.max(0, audio.duration - 0.05) : Infinity;
    audio.currentTime = Math.min(Math.max(0, time), max);
  }, []);

  const setPlaybackRate = useCallback((rate: number) => {
    if (audioRef.current) audioRef.current.playbackRate = rate;
    setPlaybackRateState(rate);
  }, []);

  return { audioRef, playing, duration, playbackRate, play, pause, stop, seek, setPlaybackRate };
}
