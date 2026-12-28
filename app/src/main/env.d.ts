// The "?nodeWorker" imports: a file bundled as a worker thread, given as a function that starts it.
/// <reference types="electron-vite/node" />

interface ImportMetaEnv {
  /** The key prices.twinmap.app knows the released app by (main/prices.ts); none in an app built from the source. */
  readonly MAIN_VITE_PRICES_KEY?: string
}
