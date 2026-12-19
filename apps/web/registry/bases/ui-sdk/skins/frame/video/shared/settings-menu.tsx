// Adapted for vidcn from Olive Bishop’s FRAME (Apache-2.0). See ATTRIBUTION.txt.
// UI SDK variant: a UI SDK menu with a submenu per setting, driven by the player store.

import {
  Menu,
  MenuContent,
  MenuItemIndicator,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@ui-sdk/react/menu';
import { useContainer } from '@videojs/react';
import { usePlayer } from '@videojs/react/video';
import type { ReactNode } from 'react';

import { cn } from '../../resolve-class-name';
import {
  CaptionsOffIcon as CaptionsOffIconPrimitive,
  CheckIcon as CheckIconPrimitive,
  ChevronIcon as ChevronIconPrimitive,
  GearIcon as GearIconPrimitive,
  SpeechIcon as SpeechIconPrimitive,
  SpeedIcon as SpeedIconPrimitive,
  SwitchesIcon as SwitchesIconPrimitive,
} from '../icons';

import { ButtonTooltip } from './tooltip';

const RATES = [0.5, 0.75, 1, 1.25, 1.5, 2];
const popupClassName = cn('media-popup', 'media-popup-safe-area', 'media-menu-popup');

interface Option {
  value: string;
  label: string;
  badge?: string;
}

function Submenu({
  icon,
  label,
  hint,
  options,
  value,
  onValueChange,
}: {
  icon: ReactNode;
  label: string;
  hint: string;
  options: Option[];
  value: string;
  onValueChange: (value: string) => void;
}) {
  if (options.length === 0) return null;
  return (
    <MenuSub>
      <MenuSubTrigger className={'media-menu-item'}>
        {icon}
        <span>{label}</span>
        <span className={'media-menu-hint'}>
          <span className={'media-menu-hint-label'}>{hint}</span>
          <ChevronIconPrimitive className={'media-menu-forward-chevron'} />
        </span>
      </MenuSubTrigger>
      <MenuSubContent className={popupClassName}>
        <div className={'media-menu-content'}>
          <span className={'media-menu-back-item'}>
            <ChevronIconPrimitive className={'media-menu-back-chevron'} />
            <span>{label}</span>
          </span>
          <MenuSeparator className={'media-menu-separator'} />
          <MenuRadioGroup className={'media-menu-radio-group'} onValueChange={onValueChange} value={value}>
            {options.map((option) => (
              <MenuRadioItem
                className={'media-menu-radio-item'}
                key={option.value}
                label={option.label}
                value={option.value}
              >
                <span>{option.label}</span>
                {option.badge ? <span className={'media-menu-badge'}>{option.badge}</span> : null}
                <MenuItemIndicator className={'media-menu-indicator'} keepMounted>
                  <CheckIconPrimitive className={'media-menu-radio-icon'} />
                </MenuItemIndicator>
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </div>
      </MenuSubContent>
    </MenuSub>
  );
}

export function SettingsMenu() {
  const container = useContainer();
  const state = usePlayer((s) => ({
    activeRendition: s.activeVideoRendition,
    audioTracks: s.audioTrackList,
    rate: s.playbackRate,
    renditions: s.videoRenditionList,
    selectAudioTrack: s.selectAudioTrack,
    selectRendition: s.selectVideoRendition,
    selectSubtitles: s.selectSubtitlesTrack,
    setRate: s.setPlaybackRate,
    textTracks: s.textTrackList,
  }));
  const captions = state.textTracks.filter((track) => track.kind === 'captions' || track.kind === 'subtitles');
  const showing = captions.find((track) => track.mode === 'showing');
  const activeAudio = state.audioTracks.find((track) => track.enabled);
  const rateLabel = (rate: number) => (rate === 1 ? 'Normal' : `${rate}×`);

  return (
    <Menu container={container}>
      <ButtonTooltip label="Settings" trigger={<MenuTrigger aria-label="Settings" className={'media-button'} />}>
        <GearIconPrimitive className={'media-button-icon'} />
        <span className={'media-settings-button-label'}>Settings</span>
      </ButtonTooltip>
      <MenuContent align="center" className={popupClassName} side="top" sideOffset={8}>
        <div className={'media-menu-content'}>
          <Submenu
            hint={state.activeRendition ? `${state.activeRendition.height}p` : 'Auto'}
            icon={<SwitchesIconPrimitive className={'media-menu-trigger-icon'} />}
            label="Quality"
            onValueChange={state.selectRendition}
            options={
              state.renditions.length > 1
                ? state.renditions.map((rendition) => ({
                    badge: (rendition.height ?? 0) >= 720 ? 'HD' : undefined,
                    label: `${rendition.height}p`,
                    value: rendition.id,
                  }))
                : []
            }
            value={state.activeRendition?.id ?? ''}
          />
          <Submenu
            hint={activeAudio?.label || ''}
            icon={<SpeechIconPrimitive className={'media-menu-trigger-icon'} />}
            label="Audio"
            onValueChange={state.selectAudioTrack}
            options={
              state.audioTracks.length > 1
                ? state.audioTracks.map((track) => ({ label: track.label || track.language || track.id, value: track.id }))
                : []
            }
            value={activeAudio?.id ?? ''}
          />
          <Submenu
            hint={rateLabel(state.rate)}
            icon={<SpeedIconPrimitive className={'media-menu-trigger-icon'} />}
            label="Speed"
            onValueChange={(value) => state.setRate(Number(value))}
            options={RATES.map((rate) => ({ label: rateLabel(rate), value: String(rate) }))}
            value={String(state.rate)}
          />
          <Submenu
            hint={showing?.label || 'Off'}
            icon={<CaptionsOffIconPrimitive className={'media-menu-trigger-icon'} />}
            label="Captions"
            onValueChange={(value) => state.selectSubtitles(value === 'off' ? null : value)}
            options={
              captions.length > 0
                ? [
                    { label: 'Off', value: 'off' },
                    ...captions.map((track) => ({ label: track.label || track.id, value: track.id })),
                  ]
                : []
            }
            value={showing?.id ?? 'off'}
          />
        </div>
      </MenuContent>
    </Menu>
  );
}
