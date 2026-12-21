"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

type ScrollRevealProps = {
  children: ReactNode;
  className?: string;
  /** Milliseconds before animation starts after entering viewport. */
  delay?: number;
  direction?: "up" | "down" | "left" | "right" | "scale";
  duration?: number;
};

const HIDDEN: Record<NonNullable<ScrollRevealProps["direction"]>, string> = {
  up: "translate-y-10 opacity-0",
  down: "-translate-y-10 opacity-0",
  left: "-translate-x-10 opacity-0",
  right: "translate-x-10 opacity-0",
  scale: "scale-[0.96] opacity-0",
};

export function ScrollReveal({
  children,
  className = "",
  delay = 0,
  direction = "up",
  duration = 700,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      setVisible(true);
      return;
    }

    const reveal = () => setVisible(true);
    const fallback = window.setTimeout(reveal, 800);

    if (typeof IntersectionObserver === "undefined") {
      reveal();
      return () => clearTimeout(fallback);
    }

    const ob = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          reveal();
          ob.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    ob.observe(el);
    return () => {
      clearTimeout(fallback);
      ob.disconnect();
    };
  }, []);

  return (
    <div
      ref={ref}
      className={`will-change-transform motion-reduce:translate-none motion-reduce:scale-100 motion-reduce:opacity-100 ${
        visible
          ? "translate-x-0 translate-y-0 scale-100 opacity-100"
          : HIDDEN[direction]
      } ${className}`}
      style={
        {
          transitionProperty: "transform, opacity",
          transitionDuration: `${duration}ms`,
          transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
          transitionDelay: visible ? `${delay}ms` : "0ms",
        } satisfies CSSProperties
      }
    >
      {children}
    </div>
  );
}
