// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: the timeline is a UI SDK slider; the chapter bands, buffer and fill
// read the same CSS custom properties the Video.js time slider sets.

import { Slider, SliderControl, SliderThumb, SliderTrack } from '@ui-sdk/react/slider';
import type { SliderValueChangeDetails } from '@ui-sdk/react/slider';
import { usePlayer } from '@videojs/react/video';
import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';

import { CoreThumbnail } from '../../../lib/core-behaviors';
import { cn } from '../../resolve-class-name';

import { attempt, flag } from './button';
import { ChapterIndex } from './chapter-index';

const SEEK_STEP = 5;
const SCRUB_INTERVAL = 150;
// Keeps the preview card inside the timeline.
const PREVIEW_HALF_WIDTH = 84;

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
}

export function TimeSlider({ audio = false }: { audio?: boolean } = {}) {
  const { buffered, chapters, currentTime, duration, seek } = usePlayer((s) => ({
    buffered: s.buffered,
    chapters: s.chaptersCues,
    currentTime: s.currentTime,
    duration: s.duration,
    seek: s.seek,
  }));
  const [held, setHeld] = useState<number | null>(null);
  const [pointer, setPointer] = useState<{ x: number; width: number } | null>(null);
  const lastScrub = useRef(0);
  const request = useRef(0);

  const seekable = Number.isFinite(duration) && duration > 0;
  const max = seekable ? duration : 1;
  const value = held ?? (seekable ? Math.min(currentTime, max) : 0);
  const bufferedEnd = buffered.find(([start, end]) => start <= value && value <= end)?.[1] ?? 0;
  const percent = (time: number) => `${(time / max) * 100}%`;
  const bands =
    seekable && chapters.length > 0
      ? chapters.map((cue) => ({ end: Math.min(cue.endTime, max), start: cue.startTime }))
      : [{ end: max, start: 0 }];
  const pointerTime = pointer ? (pointer.x / pointer.width) * max : 0;
  const pointerChapter = pointer
    ? chapters.findLast((cue) => pointerTime >= cue.startTime && pointerTime < cue.endTime)
    : undefined;
  const previewX = pointer
    ? Math.min(Math.max(pointer.x, PREVIEW_HALF_WIDTH), Math.max(PREVIEW_HALF_WIDTH, pointer.width - PREVIEW_HALF_WIDTH))
    : 0;

  const seekTo = async (target: number) => {
    request.current += 1;
    const id = request.current;
    setHeld(target);
    await attempt(() => seek(target));
    if (id === request.current) setHeld(null);
  };

  const onValueChange = (next: number, details: SliderValueChangeDetails) => {
    setHeld(next);
    const now = performance.now();
    if (details.reason === 'drag' && now - lastScrub.current >= SCRUB_INTERVAL) {
      lastScrub.current = now;
      attempt(() => seek(next));
    }
  };

  return (
    <div className={'video-controls-slider-row'}>
      <Slider<number>
        className={'media-time-slider'}
        data-pointing={flag(pointer !== null)}
        disabled={!seekable}
        format={(seconds) => `${formatTime(seconds)} of ${formatTime(duration)}`}
        largeStep={10}
        max={max}
        min={0}
        onValueChange={onValueChange}
        onValueCommit={seekTo}
        step={SEEK_STEP}
        style={
          {
            '--media-slider-buffer': percent(bufferedEnd),
            '--media-slider-fill': percent(value),
            '--media-slider-pointer': percent(pointerTime),
          } as CSSProperties
        }
        thumbAlignment="edge"
        value={value}
      >
        <SliderControl
          className={'media-time-slider-control'}
          onPointerLeave={() => setPointer(null)}
          onPointerMove={(event) => {
            const rect = event.currentTarget.getBoundingClientRect();
            setPointer({ width: rect.width, x: Math.min(rect.width, Math.max(0, event.clientX - rect.left)) });
          }}
        >
          <div className={'media-time-slider-chapters'}>
            {bands.map((band) => (
              <div
                className={'media-time-slider-chapter'}
                key={band.start}
                style={
                  {
                    '--media-slider-chapter-end': percent(band.end),
                    '--media-slider-chapter-start': percent(band.start),
                  } as CSSProperties
                }
              >
                <SliderTrack className={cn('media-time-slider-track', audio && 'media-time-slider-audio-track')}>
                  <div className={cn('media-time-slider-buffer', audio && 'media-time-slider-audio-buffer')} />
                  <div className={'media-time-slider-fill'} />
                </SliderTrack>
              </div>
            ))}
          </div>
          <ChapterIndex />
          <SliderThumb aria-label="Seek" className={'media-time-slider-thumb'} />
          {seekable ? (
            <div
              aria-hidden="true"
              className={'media-time-slider-preview'}
              style={{ left: previewX, position: 'absolute', transform: 'translateX(-50%)' }}
            >
              <CoreThumbnail className={'media-slider-thumbnail'} time={pointerTime} />
              <div className={cn('media-time-slider-preview-meta', audio && 'media-time-slider-audio-preview-meta')}>
                <div className={'media-time-slider-preview-label'}>
                  <span className={'media-time-slider-value'}>{formatTime(pointerTime)}</span>
                  <span className={'media-time-slider-chapter-title'}>{pointerChapter?.text ?? ''}</span>
                </div>
              </div>
            </div>
          ) : null}
        </SliderControl>
      </Slider>
    </div>
  );
}
