"use client";

import Image from "next/image";
import { Fragment, useState } from "react";

// STYLED COMPONENTS
import { PreviewImage, ProductImageWrapper } from "./styles";
export default function ProductGallery({ images, title }) {
  const [currentImage, setCurrentImage] = useState(0);
  const alt = title || "Peaks Sports product";
  return (
    <Fragment>
      <ProductImageWrapper>
        <Image
          fill
          alt={alt}
          src={images[currentImage]}
          sizes="(400px 400px)"
        />
      </ProductImageWrapper>

      <div className="preview-images">
        {images.map((url, ind) => (
          <PreviewImage
            key={ind}
            onClick={() => setCurrentImage(ind)}
            selected={currentImage === ind}
          >
            <Image
              fill
              alt={`${alt} thumbnail ${ind + 1}`}
              src={url}
              sizes="(48px 48px)"
            />
          </PreviewImage>
        ))}
      </div>
    </Fragment>
  );
}
