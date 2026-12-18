declare const __APP_VERSION__: string;

/** Build stamp, defined in vite.config.ts from the SYNCREL_BUILD_* environment variables. */
declare const __BUILD__: {
  sha: string;
  ref: string;
  milestone: string;
  time: string;
};
