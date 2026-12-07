"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const MAX_ZOOM = 5;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
type View = { scale: number; x: number; y: number };
const fitted: View = { scale: 1, x: 0, y: 0 };

// Shows one product photo large, over a blurred page.
// Zoom: pinch (trackpad or phone), Ctrl/⌘ + scroll, a click on the photo, or the + and − keys. Drag or scroll to look around a zoomed photo.
// Move: the arrows, the arrow keys, or a swipe. Close: Escape, the X, or a click outside the photo.
export function PhotoPreview({ photos, index, name, onChange, onClose }: { photos: string[]; index: number | null; name: string; onChange: (index: number) => void; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>(fitted);
  const [ratio, setRatio] = useState(4 / 5);
  const [dragging, setDragging] = useState(false);
  // Clicks and keys animate the zoom; pinches, scrolls and drags follow the fingers directly.
  const [smooth, setSmooth] = useState(false);
  // The latest view, for the gesture handlers below.
  const live = useRef(view);
  live.current = view;
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ startX: number; startY: number; moved: boolean; onPhoto: boolean; pinch?: { distance: number; scale: number } } | null>(null);
  const open = index !== null;
  const many = photos.length > 1;
  const zoomed = view.scale > 1.01;

  const go = (step: number) => { if (index !== null) { setView(fitted); onChange((index + step + photos.length) % photos.length); } };

  // Keeps the photo covering its frame, so it can't be dragged out of sight.
  const settle = (next: View): View => {
    const box = frame.current;
    if (!box || next.scale <= 1) return fitted;
    const width = box.offsetWidth, height = box.offsetHeight;
    const limitX = (width * (next.scale - 1)) / 2, limitY = (height * (next.scale - 1)) / 2;
    return { scale: next.scale, x: clamp(next.x, -limitX, limitX), y: clamp(next.y, -limitY, limitY) };
  };

  // Zooms in or out, keeping the spot under the pointer (or the middle of the photo) in place.
  const zoomTo = (scale: number, clientX?: number, clientY?: number, animate = false) => {
    setSmooth(animate);
    const box = frame.current;
    if (!box) return;
    const now = live.current;
    const next = clamp(scale, 1, MAX_ZOOM);
    const rect = box.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2 - now.x, centerY = rect.top + rect.height / 2 - now.y;
    const px = (clientX ?? centerX) - centerX, py = (clientY ?? centerY) - centerY;
    const factor = next / now.scale;
    setView(settle({ scale: next, x: px - (px - now.x) * factor, y: py - (py - now.y) * factor }));
  };

  useEffect(() => {
    const box = dialog.current;
    if (!box) return;
    if (open && !box.open) {
      box.showModal();
      // Stop the page behind from scrolling while the preview is open.
      document.documentElement.style.overflow = "hidden";
    }
    if (!open && box.open) box.close();
  }, [open]);

  useEffect(() => () => { document.documentElement.style.overflow = ""; }, []);

  // A trackpad pinch arrives as a scroll with Ctrl held. Handling it here stops the browser from zooming the whole page.
  useEffect(() => {
    const box = dialog.current;
    if (!box || !open) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const now = live.current;
      if (e.ctrlKey || e.metaKey) zoomTo(now.scale * Math.exp(-e.deltaY * 0.01), e.clientX, e.clientY);
      else if (now.scale > 1) { setSmooth(false); setView(settle({ ...now, x: now.x - e.deltaX, y: now.y - e.deltaY })); }
    };
    // Safari reports a trackpad pinch as its own gesture events.
    let startScale = 1;
    const onGestureStart = (e: Event) => { e.preventDefault(); startScale = live.current.scale; };
    const onGestureChange = (e: Event) => { e.preventDefault(); const g = e as Event & { scale: number; clientX: number; clientY: number }; zoomTo(startScale * g.scale, g.clientX, g.clientY); };
    box.addEventListener("wheel", onWheel, { passive: false });
    box.addEventListener("gesturestart", onGestureStart);
    box.addEventListener("gesturechange", onGestureChange);
    return () => {
      box.removeEventListener("wheel", onWheel);
      box.removeEventListener("gesturestart", onGestureStart);
      box.removeEventListener("gesturechange", onGestureChange);
    };
  });

  const close = () => dialog.current?.close();

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("button")) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    if (pointers.current.size === 1) gesture.current = { startX: e.clientX, startY: e.clientY, moved: false, onPhoto: Boolean(frame.current?.contains(e.target as Node)) };
    if (pointers.current.size === 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), scale: live.current.scale };
      gesture.current.moved = true;
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const last = pointers.current.get(e.pointerId);
    const g = gesture.current;
    if (!last || !g) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) > 6) g.moved = true;
    if (pointers.current.size === 2 && g.pinch) {
      const [a, b] = [...pointers.current.values()];
      zoomTo(g.pinch.scale * (Math.hypot(a.x - b.x, a.y - b.y) / g.pinch.distance), (a.x + b.x) / 2, (a.y + b.y) / 2);
    } else if (pointers.current.size === 1 && live.current.scale > 1) {
      setDragging(true); setSmooth(false);
      const now = live.current;
      setView(settle({ ...now, x: now.x + e.clientX - last.x, y: now.y + e.clientY - last.y }));
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!pointers.current.delete(e.pointerId)) return;
    const g = gesture.current;
    if (pointers.current.size > 0 || !g) return;
    gesture.current = null;
    setDragging(false);
    if (g.pinch) return;
    const movedX = e.clientX - g.startX;
    // A swipe on a photo that is not zoomed moves to the next or previous photo.
    if (g.moved) { if (!zoomed && many && Math.abs(movedX) > 50) go(movedX < 0 ? 1 : -1); return; }
    // A click on the photo zooms in or back out; a click beside it closes the preview.
    if (g.onPhoto) zoomTo(zoomed ? 1 : 2.5, e.clientX, e.clientY, true);
    else close();
  };

  return <dialog ref={dialog} className="photo-preview" aria-label={`${name} photos`}
    onClose={() => { document.documentElement.style.overflow = ""; setView(fitted); onClose(); }}
    onKeyDown={e => {
      if (e.key === "+" || e.key === "=") { e.preventDefault(); zoomTo(live.current.scale * 1.5, undefined, undefined, true); }
      else if (e.key === "-") { e.preventDefault(); zoomTo(live.current.scale / 1.5, undefined, undefined, true); }
      else if (e.key === "0") { e.preventDefault(); setSmooth(true); setView(fitted); }
      else if (many && e.key === "ArrowRight") { e.preventDefault(); go(1); }
      else if (many && e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    }}>
    {open && <>
      <div className={`photo-preview-stage${zoomed ? " zoomed" : ""}${dragging ? " dragging" : ""}`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
        <div ref={frame} className="photo-preview-frame" style={{ "--ratio": ratio, transform: `translate(${view.x}px, ${view.y}px) scale(${view.scale})`, transition: smooth ? undefined : "none" } as React.CSSProperties}>
          {/* Zoomed photos ask for a larger file so they stay sharp. */}
          <Image key={photos[index]} src={photos[index]} alt={`${name}, view ${index + 1}`} fill sizes={zoomed ? "300vw" : "100vw"} quality={90} priority draggable={false}
            onLoad={e => { const img = e.currentTarget; if (img.naturalWidth && img.naturalHeight) setRatio(img.naturalWidth / img.naturalHeight); }}/>
        </div>
      </div>
      <button type="button" className="photo-preview-close" aria-label="Close preview" onClick={close} autoFocus>✕</button>
      {zoomed && <button type="button" className="photo-preview-reset" onClick={() => { setSmooth(true); setView(fitted); }}>Fit to screen</button>}
      {many && <>
        <button type="button" className="photo-preview-nav prev" aria-label="Previous photo" onClick={() => go(-1)}>‹</button>
        <button type="button" className="photo-preview-nav next" aria-label="Next photo" onClick={() => go(1)}>›</button>
        <p className="photo-preview-count">{index + 1} / {photos.length}</p>
      </>}
    </>}
  </dialog>;
}
