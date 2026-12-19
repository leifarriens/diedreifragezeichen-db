import type { NextConfig } from "next";

import { nextImagesConfig } from "@ddfdb/image-optimization";
import createMDX from "@next/mdx";
import { withSentryConfig } from "@sentry/nextjs/config";

const nextConfig: NextConfig = {
  cacheComponents: true,
  images: nextImagesConfig,
  pageExtensions: ["md", "mdx", "ts", "tsx"],
  partialPrefetching: true,
  reactCompiler: true,
};

const withMDX = createMDX({
  extension: /\.(md|mdx)$/,
});

export default withSentryConfig(withMDX(nextConfig), {
  silent: !process.env.CI,
  sourcemaps: {
    upload: Boolean(process.env.SENTRY_AUTH_TOKEN),
  },
});
