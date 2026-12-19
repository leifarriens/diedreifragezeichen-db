"use client";

import { useEffect, useId, useRef, useState } from "react";

import { Card, type CardProps } from "./card";

export interface ExpandableCardProps extends CardProps {
  initialHeight?: number;
}

export function ExpandableCard({
  children,
  initialHeight = 100,
  ...props
}: ExpandableCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [hasOverflow, setHasOverflow] = useState(false);
  const [height, setHeight] = useState<"auto" | number>(initialHeight);
  const panelRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const animationFrameRef = useRef<null | number>(null);
  const id = useId();

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const measure = () => {
      setHasOverflow(content.getBoundingClientRect().height > initialHeight);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(content);
    return () => {
      observer.disconnect();
    };
  }, [initialHeight]);

  useEffect(() => {
    return () => {
      if (animationFrameRef.current !== null) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  function toggleExpanded() {
    const panel = panelRef.current;
    if (!panel) return;

    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (isExpanded) {
      const currentHeight = panel.getBoundingClientRect().height;
      setHeight(reduceMotion ? initialHeight : currentHeight);
      setIsExpanded(false);

      if (!reduceMotion) {
        animationFrameRef.current = requestAnimationFrame(() => {
          setHeight(initialHeight);
          animationFrameRef.current = null;
        });
      }
      return;
    }

    const contentHeight = contentRef.current?.scrollHeight ?? initialHeight;
    const currentHeight = panel.getBoundingClientRect().height;

    setIsExpanded(true);
    setHeight(
      reduceMotion || contentHeight <= currentHeight
        ? "auto"
        : Math.max(contentHeight, initialHeight),
    );
  }

  return (
    <Card {...props}>
      <div
        className="overflow-hidden transition-[height] duration-300 ease-in-out motion-reduce:transition-none"
        id={id}
        onTransitionEnd={(event) => {
          if (event.propertyName === "height" && isExpanded) {
            setHeight("auto");
          }
        }}
        ref={panelRef}
        style={{
          height: hasOverflow ? height : "auto",
          maskImage:
            isExpanded || !hasOverflow
              ? undefined
              : "linear-gradient(to top, transparent, black 2lh)",
        }}
      >
        <div className="flow-root" ref={contentRef}>
          {children}
        </div>
      </div>

      {hasOverflow && (
        <button
          aria-controls={id}
          aria-expanded={isExpanded}
          className="mt-4 cursor-pointer hover:opacity-80"
          onClick={toggleExpanded}
          type="button"
        >
          <div className="flex flex-col items-center justify-center">
            <span>{isExpanded ? "Weniger anzeigen" : "Mehr anzeigen"}</span>
          </div>
        </button>
      )}
    </Card>
  );
}
