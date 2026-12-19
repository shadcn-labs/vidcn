// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: a hover popover holding a vertical UI SDK slider.

import { Popover, PopoverContent } from '@ui-sdk/react/popover';
import { Slider, SliderControl, SliderIndicator, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';
import { useContainer } from '@videojs/react';
import { usePlayer } from '@videojs/react/video';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../../resolve-class-name';

import { MuteButton } from './mute-button';

const OPEN_DELAY = 200;
const CLOSE_DELAY = 100;

export function VolumePopover() {
  const container = useContainer();
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const timer = useRef(0);
  const [open, setOpen] = useState(false);
  const { muted, setMuted, setVolume, volume, volumeAvailability } = usePlayer((s) => ({
    muted: s.muted,
    setMuted: s.setMuted,
    setVolume: s.setVolume,
    volume: s.volume,
    volumeAvailability: s.volumeAvailability,
  }));
  const level = muted ? 0 : volume;

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const schedule = (next: boolean) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOpen(next), next ? OPEN_DELAY : CLOSE_DELAY);
  };

  // Without volume control (iOS), the key still mutes.
  if (volumeAvailability !== 'available') return <MuteButton />;

  return (
    <div onPointerEnter={() => schedule(true)} onPointerLeave={() => schedule(false)}>
      <MuteButton onFocus={() => schedule(true)} ref={setAnchor} />
      <Popover container={container} onOpenChange={setOpen} open={open}>
        <PopoverContent
          anchor={anchor}
          className={cn('media-popup', 'media-popup-safe-area', 'media-volume-popover-popup')}
          finalFocus="none"
          initialFocus="none"
          onPointerEnter={() => schedule(true)}
          onPointerLeave={() => schedule(false)}
          side="top"
          sideOffset={8}
        >
          <Slider<number>
            className={'media-volume-slider'}
            format={(value) => `${Math.round(value * 100)}%`}
            max={1}
            min={0}
            onValueChange={(next) => {
              setVolume(next);
              if (muted && next > 0) setMuted(false);
            }}
            orientation="vertical"
            step={0.05}
            thumbAlignment="edge"
            value={level}
          >
            <SliderControl className={'media-volume-slider-control'}>
              <SliderTrack className={'media-volume-slider-track'}>
                <SliderIndicator className={'media-volume-slider-fill'} />
              </SliderTrack>
              <SliderThumb aria-label="Volume" className={'media-volume-slider-thumb'} />
            </SliderControl>
          </Slider>
        </PopoverContent>
      </Popover>
    </div>
  );
}
