// Mock window.matchMedia for Mantine components that use useMediaQuery
Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// jsdom has no FontFaceSet; Mantine's autosize Textarea re-measures on
// document.fonts "loadingdone", so give it a no-op event target.
if (!("fonts" in document)) {
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: new EventTarget(),
  });
}

// jsdom has no ResizeObserver; components that measure overflow
// (ExpandableText, ScrollArea) only need it to exist.
if (!("ResizeObserver" in globalThis)) {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}
