'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const STORAGE_KEY = 'ghost-mentor-audio-enabled';

const createEnvelope = (
  context: AudioContext,
  gainNode: GainNode,
  gainValue: number,
  duration: number,
) => {
  const now = context.currentTime;

  gainNode.gain.setValueAtTime(0.0001, now);
  gainNode.gain.exponentialRampToValueAtTime(gainValue, now + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, now + duration);
};

export function useCinematicAudio() {
  const [enabled, setEnabled] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const enabledRef = useRef(false);
  const lastTypingTickRef = useRef(0);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    setEnabled(stored === 'true');
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'true' : 'false');
  }, [enabled]);

  useEffect(() => {
    enabledRef.current = enabled;
  }, [enabled]);

  const ensureContext = useCallback(async () => {
    if (typeof window === 'undefined') {
      return null;
    }

    const AudioContextCtor =
      window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextCtor) {
      return null;
    }

    if (!contextRef.current) {
      contextRef.current = new AudioContextCtor();
    }

    if (contextRef.current.state === 'suspended') {
      await contextRef.current.resume();
    }

    return contextRef.current;
  }, []);

  const playTone = useCallback(async ({
    frequency,
    duration,
    gain,
    type,
    targetFrequency,
  }: {
    frequency: number;
    duration: number;
    gain: number;
    type: OscillatorType;
    targetFrequency?: number;
  }) => {
    if (!enabledRef.current) {
      return;
    }

    const context = await ensureContext();

    if (!context) {
      return;
    }

    const oscillator = context.createOscillator();
    const gainNode = context.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, context.currentTime);

    if (targetFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(
        targetFrequency,
        context.currentTime + duration,
      );
    }

    createEnvelope(context, gainNode, gain, duration);

    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + duration + 0.02);
  }, [ensureContext]);

  const playTypingTick = useCallback(async () => {
    const now = Date.now();

    if (now - lastTypingTickRef.current < 75) {
      return;
    }

    lastTypingTickRef.current = now;
    await playTone({
      frequency: 980,
      targetFrequency: 860,
      duration: 0.06,
      gain: 0.012,
      type: 'triangle',
    });
  }, [playTone]);

  const playHover = useCallback(async () => {
    await playTone({
      frequency: 620,
      targetFrequency: 780,
      duration: 0.08,
      gain: 0.01,
      type: 'sine',
    });
  }, [playTone]);

  const playPressurePulse = useCallback(async () => {
    await playTone({
      frequency: 122,
      targetFrequency: 102,
      duration: 0.22,
      gain: 0.016,
      type: 'sine',
    });
  }, [playTone]);

  const playInterruption = useCallback(async () => {
    await playTone({
      frequency: 430,
      targetFrequency: 310,
      duration: 0.09,
      gain: 0.018,
      type: 'sawtooth',
    });
    window.setTimeout(() => {
      void playTone({
        frequency: 260,
        targetFrequency: 220,
        duration: 0.07,
        gain: 0.01,
        type: 'triangle',
      });
    }, 28);
  }, [playTone]);

  const playScoreReveal = useCallback(async () => {
    await playTone({
      frequency: 392,
      targetFrequency: 494,
      duration: 0.12,
      gain: 0.012,
      type: 'triangle',
    });
    window.setTimeout(() => {
      void playTone({
        frequency: 494,
        targetFrequency: 587,
        duration: 0.14,
        gain: 0.012,
        type: 'triangle',
      });
    }, 120);
  }, [playTone]);

  return {
    audioEnabled: enabled,
    setAudioEnabled: setEnabled,
    playHover,
    playInterruption,
    playPressurePulse,
    playScoreReveal,
    playTypingTick,
  };
}
