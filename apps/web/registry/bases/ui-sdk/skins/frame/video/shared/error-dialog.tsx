// UI SDK variant: an alert dialog for playback errors with a UI SDK retry button.
import { usePlayer } from '@videojs/react/video';

import { attempt, Button } from './button';

export function ErrorDialog() {
  const { dismiss, error, play } = usePlayer((s) => ({
    dismiss: s.dismissError,
    error: s.error,
    play: s.play,
  }));
  if (!error) return null;

  return (
    <>
      <div className={'media-dialog-backdrop'} data-open="" />
      <div
        aria-describedby="frame-error-description"
        aria-labelledby="frame-error-title"
        className={'media-dialog-popup'}
        data-open=""
        role="alertdialog"
      >
        <p className={'media-dialog-title'} id="frame-error-title">
          Something went wrong
        </p>
        <p className={'media-dialog-description'} id="frame-error-description">
          {error.message || 'This video can’t be played right now.'}
        </p>
        <Button
          className={'media-dialog-close'}
          onClick={() => {
            dismiss();
            attempt(play);
          }}
        >
          Try again
        </Button>
      </div>
    </>
  );
}
