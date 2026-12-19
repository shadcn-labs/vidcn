"use client";

import {
  BufferingIndicatorCore,
  BufferingIndicatorDataAttrs,
  ControlsCore,
  ControlsDataAttrs,
  PosterCore,
  PosterDataAttrs,
  SeekIndicatorCore,
  SeekIndicatorDataAttrs,
  StatusAnnouncerCore,
  StatusIndicatorCore,
  StatusIndicatorDataAttrs,
  ThumbnailCore,
  ThumbnailDataAttrs,
  TimeCore,
  TimeDataAttrs,
  TitleCore,
  TitleDataAttrs,
  VolumeIndicatorCSSVars,
  VolumeIndicatorCore,
  VolumeIndicatorDataAttrs,
  createInputIndicatorLabels,
  createStatusAnnouncerLabels,
  getRenderedIndicatorState,
  getSeekIndicatorDisplayValue,
  getStatusIndicatorDisplayValue,
  getVolumeIndicatorDisplayValue,
  isIndicatorPresent,
  mapCuesToThumbnails,
} from "@videojs/core";
import type {
  ControlsState,
  IndicatorLifecycleState,
  StatusAnnouncerLabels,
  StatusIndicatorProps,
  ThumbnailImage,
  TimeType,
} from "@videojs/core";
import {
  createDoubleTapGesture,
  createHotkey,
  createTapGesture,
  createThumbnail,
  createTransition,
  getGestureActionValue,
  getIndicatorVisibilityCoordinator,
  getMediaSnapshot,
  getStateDataAttrs,
  isHotkeyToggleAction,
  resolveGestureAction,
  resolveHotkeyAction,
  selectBuffer,
  selectControls,
  selectFullscreen,
  selectMetadata,
  selectPlayback,
  selectTextTrack,
  selectTime,
  shouldAnnounceStatusChange,
  subscribeToInputActions,
  subscribeToStatusAnnouncer,
} from "@videojs/core/dom";
import type {
  AnyPlayerStore,
  GestureActionName,
  GesturePointerType,
  GestureRegion,
  GestureType,
  HotkeyActionName,
  HotkeyOptions,
} from "@videojs/core/dom";
import { translateText } from "@videojs/core/i18n";
import {
  durationSuffixText,
  elapsedSuffixText,
  remainingSuffixText,
} from "@videojs/core/i18n/text/time";
import { useContainer, usePlayer } from "@videojs/react";
import { useLocale, useTranslator } from "@videojs/react/i18n";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import type { ComponentPropsWithoutRef, CSSProperties, ReactNode } from "react";

type DataAttrs = Record<string, string | undefined>;

function toDataAttrs<State extends object>(
  state: State,
  attrMap: Record<string, string>
): DataAttrs {
  return getStateDataAttrs(state as Record<string, unknown>, attrMap);
}

function useStableInstance<T>(factory: () => T): T {
  const ref = useRef<T | null>(null);
  if (ref.current === null) {
    ref.current = factory();
  }
  return ref.current;
}

export interface CoreBufferingIndicatorProps
  extends ComponentPropsWithoutRef<"div"> {
  delay?: number;
}

export function CoreBufferingIndicator({
  children,
  delay,
  ...props
}: CoreBufferingIndicatorProps) {
  const playback = usePlayer(selectPlayback);
  const core = useStableInstance(() => new BufferingIndicatorCore());
  core.setProps({ delay });
  if (playback) {
    core.update(playback);
  }
  const state = useSyncExternalStore(
    (cb) => core.state.subscribe(cb),
    () => core.state.current,
    () => core.state.current
  );
  if (!playback) {
    return null;
  }
  return (
    <div {...toDataAttrs(state, BufferingIndicatorDataAttrs)} {...props}>
      {children}
    </div>
  );
}

export function CoreTitle(props: ComponentPropsWithoutRef<"div">) {
  const metadata = usePlayer(selectMetadata);
  const controls = usePlayer(selectControls);
  const [core] = useState(() => new TitleCore());
  if (!metadata) {
    return null;
  }
  const state = core.getState(metadata, controls);
  if (state.hidden) {
    return null;
  }
  return (
    <div {...toDataAttrs(state, TitleDataAttrs)} {...props}>
      {state.title}
    </div>
  );
}

export interface CorePosterProps extends ComponentPropsWithoutRef<"div"> {
  imageClassName?: string;
  renderImage?: (props: ComponentPropsWithoutRef<"img">) => ReactNode;
}

export function CorePoster({
  imageClassName,
  renderImage,
  ...props
}: CorePosterProps) {
  const playback = usePlayer(selectPlayback);
  const metadata = usePlayer(selectMetadata);
  const [core] = useState(() => new PosterCore());
  const src = metadata?.poster ?? "";
  const [loadState, setLoadState] = useState<"none" | "loading" | "loaded" | "error">(
    src ? "loading" : "none"
  );
  const prevSrcRef = useRef(src);
  if (prevSrcRef.current !== src) {
    prevSrcRef.current = src;
    setLoadState(src ? "loading" : "none");
  }

  if (!playback) {
    return null;
  }

  core.setMedia({ poster: src, started: playback.started });
  core.setImageLoadState(loadState);
  const state = core.getState();

  const imgProps: ComponentPropsWithoutRef<"img"> = {
    alt: "",
    className: imageClassName,
    onError: () => setLoadState("error"),
    onLoad: () => setLoadState("loaded"),
    src: state.src || undefined,
  };

  return (
    <div {...toDataAttrs(state, PosterDataAttrs)} {...props}>
      {renderImage ? renderImage(imgProps) : <img {...imgProps} />}
    </div>
  );
}

const ControlsStateContext = createContext<ControlsState | null>(null);

export interface CoreControlsRootProps {
  children?: ReactNode;
  visibility?: "auto" | "always";
}

export function CoreControlsRoot({
  children,
  visibility = ControlsCore.defaultProps.visibility,
}: CoreControlsRootProps) {
  const controls = usePlayer(selectControls);
  const playback = usePlayer(selectPlayback);
  const [core] = useState(() => new ControlsCore());
  core.setProps({ visibility });
  core.setMedia(controls ?? null);
  core.setPlayback(playback ?? null);
  const state = core.getState();
  if (!state) {
    return null;
  }
  return (
    <ControlsStateContext.Provider value={state}>
      {children}
    </ControlsStateContext.Provider>
  );
}

export function CoreControlsBackdrop(props: ComponentPropsWithoutRef<"div">) {
  const state = useContext(ControlsStateContext);
  return (
    <div
      aria-hidden={true}
      role="presentation"
      {...(state ? toDataAttrs(state, ControlsDataAttrs) : undefined)}
      {...props}
    />
  );
}

export function CoreControlsContent(props: ComponentPropsWithoutRef<"div">) {
  const state = useContext(ControlsStateContext);
  return (
    <div
      {...(state ? toDataAttrs(state, ControlsDataAttrs) : undefined)}
      {...props}
      data-interactive=""
    />
  );
}

export function CoreControlsGroup(props: ComponentPropsWithoutRef<"div">) {
  const state = useContext(ControlsStateContext);
  const role =
    props["aria-label"] || props["aria-labelledby"] ? "group" : undefined;
  return (
    <div
      role={role}
      {...(state ? toDataAttrs(state, ControlsDataAttrs) : undefined)}
      {...props}
    />
  );
}

function formatDurationPhrase(seconds: number, locale?: string): string {
  const total = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const formatUnit = (value: number, unit: "hour" | "minute" | "second") =>
    new Intl.NumberFormat(locale, {
      style: "unit",
      unit,
      unitDisplay: "long",
    }).format(value);
  const parts: string[] = [];
  if (hours > 0) {
    parts.push(formatUnit(hours, "hour"));
  }
  if (minutes > 0) {
    parts.push(formatUnit(minutes, "minute"));
  }
  if (secs > 0 || parts.length === 0) {
    parts.push(formatUnit(secs, "second"));
  }
  return new Intl.ListFormat(locale, {
    style: "long",
    type: "conjunction",
  }).format(parts);
}

export interface CoreTimeValueProps
  extends Omit<ComponentPropsWithoutRef<"time">, "children"> {
  label?: string;
  negativeSign?: string;
  toggle?: boolean;
  type?: TimeType;
}

export function CoreTimeValue({
  label,
  negativeSign,
  toggle = false,
  type,
  ...props
}: CoreTimeValueProps) {
  const time = usePlayer(selectTime);
  const buffer = usePlayer(selectBuffer);
  const translator = useTranslator();
  const locale = useLocale();
  const [core] = useState(() => new TimeCore());
  const defaultType = type ?? TimeCore.defaultProps.type;
  const [activeType, setActiveType] = useState<TimeType>(defaultType);

  useEffect(() => {
    setActiveType(defaultType);
  }, [defaultType, toggle]);

  core.setProps({ label, negativeSign, toggle, type: activeType });
  if (!time) {
    return null;
  }
  core.setMedia({ ...time, seekable: buffer?.seekable ?? [] });
  core.setFormatLocale(locale);
  const state = core.getState();
  const attrs = core.getAttrs(state, defaultType);
  const labelParams = core.getLabelParams(state);
  const suffixText = {
    current: elapsedSuffixText,
    duration: durationSuffixText,
    remaining: remainingSuffixText,
  }[state.type];
  const resolvedLabelParams = labelParams
    ? {
        duration: translateText(suffixText, translator, {
          duration: formatDurationPhrase(Math.abs(state.seconds), locale),
        }),
      }
    : undefined;

  const toggleType = () => {
    setActiveType((current) => {
      if (defaultType === "current") {
        return current === "remaining" ? "current" : "remaining";
      }
      return current === "duration" ? "remaining" : "duration";
    });
  };

  const {
    "aria-description": ariaDescription,
    "aria-disabled": ariaDisabled,
    "aria-label": ariaLabel,
    ...restAttrs
  } = attrs;

  return (
    <time
      {...toDataAttrs(state, TimeDataAttrs)}
      {...restAttrs}
      aria-description={
        ariaDescription ? translateText(ariaDescription, translator) : undefined
      }
      aria-disabled={ariaDisabled === "true" ? true : undefined}
      aria-label={translateText(ariaLabel, translator, resolvedLabelParams)}
      dateTime={toggle || state.unavailable ? undefined : state.datetime}
      {...(toggle
        ? {
            onClick: (event) => {
              if (event.defaultPrevented || state.disabled) {
                return;
              }
              toggleType();
            },
            onKeyDown: (event) => {
              if (
                event.defaultPrevented ||
                state.disabled ||
                (event.key !== "Enter" && event.key !== " ")
              ) {
                return;
              }
              event.preventDefault();
              if (!event.repeat) {
                toggleType();
              }
            },
          }
        : undefined)}
      {...props}
    >
      {state.negative ? (
        <>
          <span aria-hidden="true">
            {negativeSign ?? TimeCore.defaultProps.negativeSign}
          </span>
          {state.text}
        </>
      ) : (
        state.text
      )}
    </time>
  );
}

export interface CoreThumbnailProps extends ComponentPropsWithoutRef<"div"> {
  thumbnails?: ThumbnailImage[];
  time?: number;
}

export function CoreThumbnail({
  style,
  thumbnails: externalThumbnails,
  time = 0,
  ...props
}: CoreThumbnailProps) {
  const [core] = useState(() => new ThumbnailCore());
  const divRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const textTrack = usePlayer(selectTextTrack);
  usePlayer(selectFullscreen);
  const [, setToken] = useState(0);

  const handle = useStableInstance(() =>
    createThumbnail({
      getContainer: () => divRef.current,
      getImg: () => imgRef.current,
      onStateChange: () => setToken((t) => t + 1),
    })
  );

  useEffect(() => handle.connect(), [handle]);

  const imageRef = useCallback(
    (img: HTMLImageElement | null) => {
      const prev = imgRef.current;
      imgRef.current = img;
      if (img) {
        handle.connect();
      } else if (prev) {
        handle.disconnectImg(prev);
      }
    },
    [handle]
  );

  const thumbnails = useMemo(() => {
    if (externalThumbnails && externalThumbnails.length > 0) {
      return externalThumbnails;
    }
    const track = textTrack?.thumbnailsTrack;
    return track && track.cues.length > 0
      ? mapCuesToThumbnails(track.cues, track.src ?? undefined)
      : [];
  }, [externalThumbnails, textTrack]);

  const thumbnail = useMemo(
    () => core.findActiveThumbnail(thumbnails, time),
    [core, thumbnails, time]
  );

  handle.updateSrc(thumbnail?.url);
  const state = core.getState(handle.loading, handle.error, thumbnail);

  let containerStyle: CSSProperties = { overflow: "hidden", ...style };
  let imageStyle: CSSProperties | undefined;

  if (thumbnail && handle.naturalWidth && handle.naturalHeight) {
    const constraints = handle.readConstraints();
    const result = core.resize(
      thumbnail,
      handle.naturalWidth,
      handle.naturalHeight,
      constraints
    );
    if (result) {
      containerStyle = {
        ...style,
        height: result.containerHeight,
        overflow: "hidden",
        width: result.containerWidth,
      };
      imageStyle = {
        height: result.imageHeight,
        maxWidth: "none",
        transform:
          result.offsetX || result.offsetY
            ? `translate(-${result.offsetX}px, -${result.offsetY}px)`
            : undefined,
        width: result.imageWidth,
      };
    }
  }

  return (
    <div
      ref={divRef}
      {...toDataAttrs(state, ThumbnailDataAttrs)}
      {...core.getAttrs(state)}
      style={containerStyle}
      {...props}
    >
      {thumbnail?.url ? (
        <img
          alt=""
          crossOrigin={
            externalThumbnails?.length
              ? undefined
              : (textTrack?.thumbnailsTrack?.crossOrigin ?? undefined)
          }
          ref={imageRef}
          src={thumbnail.url}
          style={imageStyle}
        />
      ) : null}
    </div>
  );
}

export interface CoreStatusAnnouncerProps
  extends ComponentPropsWithoutRef<"div"> {
  closeDelay?: number;
  labels?: Partial<StatusAnnouncerLabels>;
}

export function CoreStatusAnnouncer({
  closeDelay,
  labels,
  ...props
}: CoreStatusAnnouncerProps) {
  const translator = useTranslator();
  const locale = useLocale();
  const core = useStableInstance(() => new StatusAnnouncerCore());
  const store = usePlayer();
  const container = useContainer();

  core.setProps({
    closeDelay,
    labels: { ...createStatusAnnouncerLabels(translator, locale), ...labels },
    shouldAnnounce: () => shouldAnnounceStatusChange(container),
  });

  useEffect(() => subscribeToStatusAnnouncer(store, core), [core, store]);

  const state = useSyncExternalStore(
    (cb) => core.state.subscribe(cb),
    () => core.state.current,
    () => core.state.current
  );

  return (
    <div role="status" {...props}>
      <span data-status-announcer-content="" key={state.generation}>
        {state.label ?? ""}
      </span>
    </div>
  );
}

export interface CoreHotkeyProps {
  action: HotkeyActionName;
  disabled?: boolean;
  keys: string;
  target?: HotkeyOptions["target"];
  value?: number;
}

export function CoreHotkey({
  action,
  disabled,
  keys,
  target,
  value,
}: CoreHotkeyProps) {
  const store = usePlayer();
  const container = useContainer();

  useEffect(() => {
    if (!container || !keys || !action || disabled) {
      return;
    }
    const resolver = resolveHotkeyAction(action);
    if (!resolver) {
      return;
    }
    return createHotkey(container, {
      action,
      disabled,
      keys,
      onActivate: (_event, key) => {
        resolver({ key, store: store as AnyPlayerStore, value });
      },
      repeatable: !isHotkeyToggleAction(action),
      target,
      value,
    });
  }, [action, container, disabled, keys, store, target, value]);

  return null;
}

export interface CoreGestureProps {
  action: GestureActionName;
  disabled?: boolean;
  pointer?: GesturePointerType;
  region?: GestureRegion;
  type: GestureType;
  value?: number;
}

export function CoreGesture({
  action,
  disabled,
  pointer,
  region,
  type,
  value,
}: CoreGestureProps) {
  const store = usePlayer();
  const container = useContainer();

  useEffect(() => {
    if (!container || !type || !action) {
      return;
    }
    const resolver = resolveGestureAction(action);
    if (!resolver) {
      return;
    }
    const actionValue = getGestureActionValue(action, region, value);
    let state = store.state;
    const options = {
      action,
      disabled,
      onPointerDown: () => {
        state = store.state;
      },
      pointer,
      region,
      value: actionValue,
    };
    const onActivate = (event: PointerEvent) => {
      resolver({
        event,
        state,
        store: store as AnyPlayerStore,
        value: actionValue,
      });
    };
    if (type === "doubletap") {
      return createDoubleTapGesture(container, onActivate, options);
    }
    if (type === "tap") {
      return createTapGesture(container, onActivate, options);
    }
  }, [action, container, disabled, pointer, region, store, type, value]);

  return null;
}

function useCoreIndicator<
  Core extends {
    close: () => void;
    processEvent: (event: any, snapshot: any) => boolean;
    setProps: (props: any) => void;
    state: {
      current: IndicatorLifecycleState;
      subscribe: (cb: () => void) => () => void;
    };
  },
>(
  factory: () => Core,
  props: Parameters<Core["setProps"]>[0],
  replayOnUpdate = true
) {
  type State = Core["state"]["current"];
  const container = useContainer();
  const store = usePlayer();
  const core = useStableInstance(factory);
  core.setProps(props);

  const coordinatorRef = useRef<ReturnType<
    typeof getIndicatorVisibilityCoordinator
  > | null>(null);
  const [handle] = useState(() => ({ close: () => core.close() }));

  useEffect(() => {
    if (!container) {
      return;
    }
    const coordinator = getIndicatorVisibilityCoordinator(container);
    coordinatorRef.current = coordinator;
    return coordinator.register(handle);
  }, [container, handle]);

  useEffect(() => {
    if (!container) {
      return;
    }
    return subscribeToInputActions(container, (event) => {
      if (core.processEvent(event, getMediaSnapshot(store))) {
        coordinatorRef.current?.show(handle);
      }
    });
  }, [container, core, handle, store]);

  const currentState = useSyncExternalStore(
    (cb) => core.state.subscribe(cb),
    () => core.state.current,
    () => core.state.current
  );

  const elementRef = useRef<HTMLDivElement>(null);
  const currentStateRef = useRef(currentState);
  const snapshotRef = useRef(currentState);
  const transition = useStableInstance(() => createTransition());
  currentStateRef.current = currentState;

  const transitionState = useSyncExternalStore(
    (cb) => transition.state.subscribe(cb),
    () => transition.state.current,
    () => transition.state.current
  );

  useLayoutEffect(() => {
    if (currentState.open) {
      const nextState = currentStateRef.current;
      if (nextState.generation !== currentState.generation) {
        return;
      }
      snapshotRef.current = nextState;
      const tState = transition.state.current;
      if (!tState.active || replayOnUpdate) {
        transition.open(elementRef.current);
      } else if (tState.status === "ending") {
        transition.cancel();
      }
      return;
    }
    const { active, status } = transition.state.current;
    if (active && status !== "ending") {
      transition.close(elementRef.current);
    }
  }, [currentState.generation, currentState.open, replayOnUpdate, transition]);

  return {
    elementRef,
    present: isIndicatorPresent(currentState, transitionState),
    state: getRenderedIndicatorState(
      currentState,
      snapshotRef.current,
      transitionState
    ) as State,
  };
}

export interface CoreStatusIndicatorProps
  extends ComponentPropsWithoutRef<"div"> {
  actions?: StatusIndicatorProps["actions"];
  closeDelay?: number;
  valueClassName?: string;
}

export function CoreStatusIndicator({
  actions,
  children,
  closeDelay,
  valueClassName,
  ...props
}: CoreStatusIndicatorProps) {
  const translator = useTranslator();
  const labels = useMemo(
    () => createInputIndicatorLabels(translator),
    [translator]
  );
  const { elementRef, present, state } = useCoreIndicator(
    () => new StatusIndicatorCore(),
    { actions, closeDelay, labels },
    false
  );
  if (!present) {
    return null;
  }
  const value = getStatusIndicatorDisplayValue(state);
  return (
    <div
      ref={elementRef}
      {...toDataAttrs(state, StatusIndicatorDataAttrs)}
      {...props}
    >
      {children}
      <span className={valueClassName}>{value}</span>
    </div>
  );
}

export interface CoreVolumeIndicatorProps
  extends ComponentPropsWithoutRef<"div"> {
  closeDelay?: number;
  fillClassName?: string;
  valueClassName?: string;
}

export function CoreVolumeIndicator({
  children,
  closeDelay,
  fillClassName,
  valueClassName,
  ...props
}: CoreVolumeIndicatorProps) {
  const translator = useTranslator();
  const labels = useMemo(
    () => createInputIndicatorLabels(translator),
    [translator]
  );
  const { elementRef, present, state } = useCoreIndicator(
    () => new VolumeIndicatorCore(),
    { closeDelay, labels },
    false
  );
  if (!present) {
    return null;
  }
  const fillStyle = state.fill
    ? ({ [VolumeIndicatorCSSVars.fill]: state.fill } as CSSProperties)
    : undefined;
  return (
    <div
      ref={elementRef}
      {...toDataAttrs(state, VolumeIndicatorDataAttrs)}
      {...props}
    >
      <div className={fillClassName} style={fillStyle}>
        {children}
        <span className={valueClassName}>
          {getVolumeIndicatorDisplayValue(state)}
        </span>
      </div>
    </div>
  );
}

export interface CoreSeekIndicatorProps
  extends ComponentPropsWithoutRef<"div"> {
  closeDelay?: number;
  valueClassName?: string;
}

export function CoreSeekIndicator({
  children,
  closeDelay,
  valueClassName,
  ...props
}: CoreSeekIndicatorProps) {
  const locale = useLocale();
  const { elementRef, present, state } = useCoreIndicator(
    () => new SeekIndicatorCore(),
    { closeDelay, locale },
    true
  );
  if (!present) {
    return null;
  }
  return (
    <div
      ref={elementRef}
      {...toDataAttrs(state, SeekIndicatorDataAttrs)}
      {...props}
    >
      {children}
      <span className={valueClassName}>
        {getSeekIndicatorDisplayValue(state)}
      </span>
    </div>
  );
}
