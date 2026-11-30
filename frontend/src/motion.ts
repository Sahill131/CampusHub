import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

export const EASE_EXPO = "expo.out";
export const EASE_EDITORIAL = "power4.out";
export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: no-preference)";
export const FINE_POINTER_QUERY = "(hover: hover) and (pointer: fine)";

/**
 * Runs GSAP animations only when the user allows motion, using a scoped
 * matchMedia context that automatically cleans up on unmount or dependency change.
 */
export function useEditorialMotion(
  setup: (context: { isFinePointer: boolean }) => void | (() => void),
  scope: React.RefObject<HTMLElement | null>,
  dependencies: unknown[] = []
) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          allowMotion: REDUCED_MOTION_QUERY,
          finePointer: FINE_POINTER_QUERY
        },
        (ctx) => {
          const { allowMotion, finePointer } = ctx.conditions ?? {};
          if (!allowMotion) return;
          return setup({ isFinePointer: Boolean(finePointer) });
        }
      );
      return () => mm.revert();
    },
    { scope, dependencies }
  );
}

/**
 * Editorial Awwwards clip-path upward reveal for non-focusable typography and headers.
 */
export function revealClipElements(
  targets: gsap.TweenTarget,
  options: { delay?: number; duration?: number; stagger?: number; y?: number } = {}
) {
  return gsap.from(targets, {
    clipPath: "inset(0 0 100% 0)",
    y: options.y ?? 26,
    opacity: 0,
    duration: options.duration ?? 0.85,
    delay: options.delay ?? 0,
    stagger: options.stagger ?? 0.08,
    ease: EASE_EXPO,
    clearProps: "transform,opacity,clipPath"
  });
}

/**
 * Choreographed card stagger with ScrollTrigger batching for smooth scroll reveals.
 */
export function revealCardBatch(
  elements: Element[],
  options: { delay?: number; stagger?: number; y?: number } = {}
) {
  if (!elements.length) return;
  gsap.set(elements, { opacity: 0, y: options.y ?? 24, scale: 0.98 });
  ScrollTrigger.batch(elements, {
    start: "top 95%",
    once: true,
    onEnter: (batch) => {
      gsap.to(batch, {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.65,
        delay: options.delay ?? 0,
        stagger: options.stagger ?? 0.06,
        ease: EASE_EDITORIAL,
        overwrite: true,
        clearProps: "transform,opacity"
      });
    }
  });
  ScrollTrigger.refresh();
}

/**
 * Smoothly counts integer KPI values up from zero without hiding layout.
 */
export function animateNumericCounters(elements: Element[]) {
  elements.forEach((element) => {
    const raw = element.textContent?.trim() ?? "";
    const target = Number(raw);
    if (!Number.isInteger(target) || target <= 0) return;
    const counter = { value: 0 };
    gsap.to(counter, {
      value: target,
      duration: 0.9,
      ease: "power3.out",
      onUpdate: () => {
        element.textContent = String(Math.round(counter.value));
      }
    });
  });
}

export interface ParallaxLayer {
  target: gsap.TweenTarget;
  xRange: number;
  yRange: number;
  rotateRange?: number;
}

/**
 * Multi-layer pointer-reactive parallax using gsap.quickTo for 60fps depth.
 */
export function bindPointerParallax(surface: HTMLElement, layers: ParallaxLayer[]) {
  const controllers = layers.map((layer) => ({
    xTo: gsap.quickTo(layer.target, "x", { duration: 0.55, ease: "power3.out" }),
    yTo: gsap.quickTo(layer.target, "y", { duration: 0.55, ease: "power3.out" }),
    rotTo: layer.rotateRange
      ? gsap.quickTo(layer.target, "rotation", { duration: 0.65, ease: "power3.out" })
      : null,
    xRange: layer.xRange,
    yRange: layer.yRange,
    rotateRange: layer.rotateRange ?? 0
  }));

  const onMove = (event: PointerEvent) => {
    const rect = surface.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    controllers.forEach((ctrl) => {
      ctrl.xTo(nx * ctrl.xRange);
      ctrl.yTo(ny * ctrl.yRange);
      if (ctrl.rotTo) ctrl.rotTo(nx * ctrl.rotateRange);
    });
  };

  const onLeave = () => {
    controllers.forEach((ctrl) => {
      ctrl.xTo(0);
      ctrl.yTo(0);
      if (ctrl.rotTo) ctrl.rotTo(0);
    });
  };

  surface.addEventListener("pointermove", onMove);
  surface.addEventListener("pointerleave", onLeave);
  return () => {
    surface.removeEventListener("pointermove", onMove);
    surface.removeEventListener("pointerleave", onLeave);
  };
}

/**
 * Subtle magnetic pointer pull on primary action buttons.
 */
export function bindMagneticHover(buttons: HTMLElement[], strength = 6) {
  const cleanups: Array<() => void> = [];
  buttons.forEach((button) => {
    const xTo = gsap.quickTo(button, "x", { duration: 0.4, ease: "power3.out" });
    const yTo = gsap.quickTo(button, "y", { duration: 0.4, ease: "power3.out" });

    const onMove = (event: PointerEvent) => {
      const rect = button.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const dx = ((event.clientX - rect.left) / rect.width - 0.5) * strength * 2;
      const dy = ((event.clientY - rect.top) / rect.height - 0.5) * strength * 2;
      xTo(dx);
      yTo(dy);
    };

    const onLeave = () => {
      xTo(0);
      yTo(0);
    };

    button.addEventListener("pointermove", onMove);
    button.addEventListener("pointerleave", onLeave);
    cleanups.push(() => {
      button.removeEventListener("pointermove", onMove);
      button.removeEventListener("pointerleave", onLeave);
    });
  });

  return () => cleanups.forEach((fn) => fn());
}

export { gsap, ScrollTrigger };
