declare module 'vanta/dist/vanta.net.min' {
  type VantaOptions = Record<string, unknown> & { el: HTMLElement; THREE: unknown };
  type VantaEffect = { destroy: () => void };
  const NET: (options: VantaOptions) => VantaEffect;
  export default NET;
}
