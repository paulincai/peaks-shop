"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// GLOBAL CUSTOM COMPONENTS
import Link from "components/smart-link";
import LazyImage from "components/LazyImage";

// Revert to the main image after this long without another selection.
const REVERT_DELAY_MS = 8000;
// Matches the galleryFadeOut animation in ./styles.
const FADE_MS = 450;

export default function ProductImageGallery({ href, images, title }) {
  const galleryImages = images?.length ? images : [""];
  const [activeIndex, setActiveIndex] = useState(0);
  const [previousIndex, setPreviousIndex] = useState(null);
  const activeRef = useRef(0);
  const fadeTimer = useRef(null);

  const showImage = useCallback((next) => {
    const current = activeRef.current;

    if (next === current) return;

    activeRef.current = next;
    setActiveIndex(next);
    setPreviousIndex(current);

    window.clearTimeout(fadeTimer.current);
    fadeTimer.current = window.setTimeout(
      () => setPreviousIndex(null),
      FADE_MS,
    );
  }, []);

  // The main image is index 0. Selecting any other image starts an idle
  // countdown that fades back to it.
  useEffect(() => {
    if (activeIndex === 0) return;

    const timer = window.setTimeout(() => showImage(0), REVERT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [activeIndex, showImage]);

  useEffect(() => () => window.clearTimeout(fadeTimer.current), []);

  return (
    <>
      <Link href={href}>
        <span className="gallery-frame">
          {/* MAIN IMAGE */}
          <LazyImage
            priority
            alt={title}
            width={500}
            height={500}
            src={galleryImages[activeIndex]}
            className="thumbnail"
          />

          {/* PREVIOUS IMAGE FADES OUT OVER THE NEW ONE */}
          {previousIndex !== null ? (
            <LazyImage
              key={`fade-${previousIndex}`}
              alt=""
              width={500}
              height={500}
              src={galleryImages[previousIndex]}
              className="thumbnail gallery-fade-out"
            />
          ) : null}
        </span>
      </Link>

      {/* IMAGE THUMBNAILS */}
      {galleryImages.length > 1 ? (
        <div className="thumbs">
          {galleryImages.map((src, index) => (
            <button
              key={`${src}-${index}`}
              type="button"
              aria-label={`View image ${index + 1}`}
              aria-pressed={index === activeIndex}
              className={index === activeIndex ? "thumb active" : "thumb"}
              onClick={() => showImage(index)}
            >
              <LazyImage alt="" width={80} height={80} src={src} />
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}
