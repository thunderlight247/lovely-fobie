"use client";

import NextImage, { type ImageLoader, type ImageProps } from "next/image";

/**
 * next/image, plus support for photos uploaded from the Studio Desk:
 * those live at /media/… and are resized by our own route (with Cloudflare
 * Images) instead of the /_next/image optimizer. Everything else is unchanged.
 */
const mediaLoader: ImageLoader = ({ src, width, quality }) => `${src}?w=${width}&q=${quality ?? 75}`;

export default function Image(props: ImageProps) {
  const isMedia = typeof props.src === "string" && props.src.startsWith("/media/");
  // eslint-disable-next-line jsx-a11y/alt-text -- alt is passed through in props
  return <NextImage {...props} loader={isMedia ? mediaLoader : props.loader} />;
}
