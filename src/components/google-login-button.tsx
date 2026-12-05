"use client";

import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { useEffect, useRef, useState } from "react";

const MIN_WIDTH = 220;
const MAX_WIDTH = 400;

/**
 * `@react-oauth/google`'s `GoogleLogin` only accepts a fixed pixel `width`
 * (no "100%"/responsive option) - it was hardcoded to 384 here, which
 * overflowed the auth card on narrow mobile viewports (<~416px once the
 * card's own padding is subtracted). This measures the actual container
 * width with a ResizeObserver and feeds that back in as the `width` prop,
 * clamped so the button never grows wider than Google's own max and never
 * shrinks below a usable tap target.
 */
export function GoogleLoginButton({
  onSuccess,
  onError,
  text,
}: {
  onSuccess: (response: CredentialResponse) => void;
  onError: () => void;
  text: "signin_with" | "signup_with" | "continue_with";
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(MAX_WIDTH);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const measured = el.getBoundingClientRect().width;
      if (measured > 0) {
        setWidth(Math.round(Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, measured))));
      }
    };

    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={containerRef} className="w-full">
      <GoogleLogin
        onSuccess={onSuccess}
        onError={onError}
        theme="outline"
        size="large"
        text={text}
        width={width}
      />
    </div>
  );
}
