"use client";

/*
 * FIELD — speed key (SPEC §7, Figma 169:149)
 * Copyright 2026 Zazzy (@zazzygfx)
 * Licensed under the Apache License, Version 2.0
 * Modified for vidcn: a UI SDK button, popover and toggle group driven by the Video.js store.
 *
 * Click cycles 1 → 1.25 → 1.5 → 2 → 0.5, the label crossfades. Hold ≥350 ms,
 * or < / >, opens a tray of 7 keys that grows out of the speed key. One tap
 * each; ←/→ move between them; Esc closes.
 */
import { Button } from "@ui-sdk/react/button";
import { Popover, PopoverContent } from "@ui-sdk/react/popover";
import { Toggle, ToggleGroup } from "@ui-sdk/react/toggle";
import { useContainer, useHotkey } from "@videojs/react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent, PointerEvent as ReactPointerEvent } from "react";

import { prefersReducedMotion, useFieldContext } from "./context";
import { KeyTip } from "./keys";
import { useField } from "./player";

export const TRAY_RATES = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
const CYCLE = [1, 1.25, 1.5, 2, 0.5];
const HOLD_MS = 350;
const PEEK_MS = 1500;
const TICK_IDS = TRAY_RATES.map((rate) => `tick-${rate}`);

const nextInCycle = (rate: number) =>
  CYCLE[(CYCLE.indexOf(rate) + 1) % CYCLE.length] ?? 1;

export const SpeedKey = () => {
  const { lock, sounds, announce } = useFieldContext();
  const container = useContainer();
  const { rate, setRate, availability } = useField((s) => ({
    availability: s.playbackRateAvailability,
    rate: s.playbackRate,
    setRate: s.setPlaybackRate,
  }));
  const [key, setKey] = useState<HTMLButtonElement | null>(null);
  const [open, setOpen] = useState(false);
  const [focusTray, setFocusTray] = useState(false);
  const labelRef = useRef<HTMLSpanElement>(null);
  const timers = useRef({ hold: 0, peek: 0 });
  const held = useRef(false);
  const shownRate = useRef(rate);

  useEffect(() => {
    const pending = timers.current;
    return () => {
      window.clearTimeout(pending.hold);
      window.clearTimeout(pending.peek);
    };
  }, []);

  // The label crossfades only on a real change.
  useLayoutEffect(() => {
    if (shownRate.current === rate) {
      return;
    }
    shownRate.current = rate;
    const label = labelRef.current;
    if (label && !prefersReducedMotion()) {
      for (const animation of label.getAnimations()) {
        animation.cancel();
      }
      label.animate([{ opacity: 0.25 }, { opacity: 1 }], {
        duration: 140,
        easing: "ease-out",
      });
    }
  }, [rate]);

  const changeOpen = (next: boolean, focus = false) => {
    window.clearTimeout(timers.current.peek);
    setFocusTray(focus);
    if (next === open) {
      return;
    }
    setOpen(next);
    lock("tray", next);
    if (next) {
      sounds.play("menu");
    }
  };
  useEffect(() => () => lock("tray", false), [lock]);

  const peek = () => {
    changeOpen(true);
    timers.current.peek = window.setTimeout(() => {
      if (!document.activeElement?.closest(".field-tray")) {
        changeOpen(false);
      }
    }, PEEK_MS);
  };

  /* ---------- < / > step the speed and show the tray ---------- */
  const stepRate = (direction: 1 | -1) => {
    const i = TRAY_RATES.indexOf(rate);
    const from = i === -1 ? TRAY_RATES.indexOf(1) : i;
    const next =
      TRAY_RATES[Math.max(0, Math.min(TRAY_RATES.length - 1, from + direction))];
    setRate(next);
    announce(`Speed ${next}×`);
    peek();
  };
  useHotkey({ action: "speedUp", keys: ">", onActivate: () => stepRate(1) });
  useHotkey({ action: "speedDown", keys: "<", onActivate: () => stepRate(-1) });

  /* ---------- Hold the key ≥350 ms ---------- */
  const onPointerDown = (event: ReactPointerEvent) => {
    if (event.button !== 0) {
      return;
    }
    held.current = false;
    timers.current.hold = window.setTimeout(() => {
      held.current = true;
      changeOpen(true, true);
    }, HOLD_MS);
  };
  const cancelHold = () => window.clearTimeout(timers.current.hold);
  const onClick = (event: MouseEvent) => {
    if (held.current) {
      // The hold opened the tray: this release must not also cycle.
      event.preventDefault();
      held.current = false;
      return;
    }
    const next = nextInCycle(rate);
    setRate(next);
    announce(`Speed ${next}×`);
  };

  const idx = TRAY_RATES.indexOf(rate);
  const disabled = availability === "unsupported";

  return (
    <>
      <KeyTip
        label="Playback rate"
        trigger={
          <Button
            aria-expanded={open}
            aria-haspopup="true"
            className="field-key field-speed"
            disabled={disabled}
            focusableWhenDisabled
            onClick={onClick}
            onPointerCancel={cancelHold}
            onPointerDown={onPointerDown}
            onPointerLeave={cancelHold}
            onPointerUp={cancelHold}
            ref={setKey}
          />
        }
      >
        <span aria-hidden="true" className="field-speed-label" ref={labelRef}>
          {rate}×
        </span>
        <span aria-hidden="true" className="field-speed-ticks">
          {TICK_IDS.map((id, i) => (
            <i data-on={i <= idx ? "" : undefined} key={id} />
          ))}
        </span>
      </KeyTip>
      <Popover
        container={container}
        modal={false}
        onOpenChange={(next) => changeOpen(next)}
        open={open}
      >
        <PopoverContent
          aria-label="Playback speed"
          className="field-tray"
          finalFocus={focusTray ? "trigger" : "none"}
          initialFocus={() =>
            focusTray
              ? key?.ownerDocument.querySelector<HTMLElement>(
                  ".field-tray [data-pressed]"
                )
              : null
          }
          side="top"
          sideOffset={13}
          {...(key ? { anchor: key } : {})}
        >
          <ToggleGroup
            className="field-tray-keys"
            loop
            onValueChange={(value) => {
              const next = Number(value[0]);
              if (!Number.isFinite(next)) {
                return;
              }
              setRate(next);
              sounds.play("tick");
              changeOpen(false, true);
              key?.focus();
            }}
            orientation="horizontal"
            value={[String(rate)]}
          >
            {TRAY_RATES.map((r) => (
              <Toggle className="field-tray-key" key={r} value={String(r)}>
                {r}×
              </Toggle>
            ))}
          </ToggleGroup>
        </PopoverContent>
      </Popover>
    </>
  );
};
