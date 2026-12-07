"use client";

import { forwardRef } from "react";
import NextLink from "next/link";

// GLOBAL CUSTOM CONTEXT
import { prefixEmbed, useEmbedBasePath } from "contexts/EmbedContext";

// Drop-in replacement for `next/link` that keeps internal links inside
// the embeddable shop ("/embed") when rendered there. Everywhere else it
// behaves exactly like `next/link`.
const SmartLink = forwardRef(function SmartLink({ href, ...props }, ref) {
  const basePath = useEmbedBasePath();
  return <NextLink ref={ref} href={prefixEmbed(basePath, href)} {...props} />;
});

export default SmartLink;
