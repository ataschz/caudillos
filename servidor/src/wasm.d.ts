declare module "*.wasm?url&inline" {
  const url: string;
  export default url;
}
declare module "*.wasm" {
  const binary: WebAssembly.Module;
  export default binary;
}
/** See vite.config.ts. */
declare const __PAGE__: string;
/** The whole Cartilla, also what has not begun: juego/tools/cartilla.mjs. */
declare module "virtual:cartilla-entera" {
  export const GROUPS: [string, string][];
  export const PAGES: { id: string }[];
  export const SHEET: string;
}
