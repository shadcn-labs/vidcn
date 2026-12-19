import { useEffect, useRef } from "react";

const playbackId = "BV3YZtogl89mg9VcNBhhnHm02Y34zI1nlMuMQfAbl3dM";

export const previewMedia = {
  poster: `https://image.mux.com/${playbackId}/thumbnail.jpg?width=1280&time=4`,
  src: `https://stream.mux.com/${playbackId}/highest.mp4`,
};

type MountPlayer = (
  host: HTMLElement,
  media: typeof previewMedia
) => () => void;

export const HtmlComponentPreview = ({ mount }: { mount: MountPlayer }) => {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (host) {
      return mount(host, previewMedia);
    }
  }, [mount]);

  return <div ref={hostRef} className="aspect-video w-full" />;
};
