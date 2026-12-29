/** Lightweight DOM CustomEvent bus feeding the CallPanel live Inspector box. */

export interface InspectPayload {
  name: string;
  rule: string;
  id?: string;
  slot?: string;
  trait?: string;
  traitColor?: string;
  signIcon?: string | null;
}

export const INSPECT_EVENT = "fbr:inspect";

export function publishInspect(payload: InspectPayload): void {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent<InspectPayload>(INSPECT_EVENT, { detail: payload }));
}

export function subscribeInspect(handler: (payload: InspectPayload) => void): () => void {
  if (typeof window === "undefined") return () => {};
  const listener = (ev: Event) => {
    const custom = ev as CustomEvent<InspectPayload>;
    if (custom.detail) {
      handler(custom.detail);
    }
  };
  window.addEventListener(INSPECT_EVENT, listener);
  return () => window.removeEventListener(INSPECT_EVENT, listener);
}
