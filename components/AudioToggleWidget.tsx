"use client";

import { useEffect, useState } from "react";
import { SpeakerSimpleHigh, SpeakerSimpleSlash } from "@phosphor-icons/react";
import { isAudioMuted, toggleMuteAudio } from "@/lib/race-audio";

interface AudioToggleWidgetProps {
  dark?: boolean;
}

export default function AudioToggleWidget({ dark = false }: AudioToggleWidgetProps) {
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(isAudioMuted());
  }, []);

  function handleToggle() {
    const nextMute = toggleMuteAudio();
    setMuted(nextMute);
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      className={`flex h-9 w-9 items-center justify-center rounded-full border-2 cursor-pointer select-none transition ${
        dark
          ? "border-very-dark bg-charcoal-text text-warm-cream hover:text-lime-accent"
          : "border-charcoal-text border-b-3 bg-pure-white text-charcoal-text hover:bg-light-beige active:translate-y-0.5"
      }`}
      title={muted ? "Unmute audio / Aktifkan suara" : "Mute audio / Bisukan suara"}
      aria-label={muted ? "Unmute audio" : "Mute audio"}
    >
      {muted ? (
        <SpeakerSimpleSlash size={16} weight="bold" />
      ) : (
        <SpeakerSimpleHigh size={16} weight="bold" />
      )}
    </button>
  );
}
