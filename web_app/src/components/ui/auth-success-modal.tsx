"use client";

import { useEffect, useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { LayoutDashboard } from "lucide-react";

// ─── Constants ───────────────────────────────────────────

const REDIRECT_DELAY_MS = 3200;
const TICK_MS = 30;

// ─── Types ───────────────────────────────────────────────

interface AuthSuccessModalProps {
  isOpen: boolean;
  username: string;
  title: string;
  subtitle: string;
  redirectingText: string;
  onRedirect: () => void;
}

function AuthSuccessModalContent({
  username,
  title,
  subtitle,
  redirectingText,
  onRedirect,
}: AuthSuccessModalProps) {
  const [progress, setProgress] = useState(100);
  const dialogRef = useRef<HTMLDivElement>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const step = (TICK_MS / REDIRECT_DELAY_MS) * 100;
    intervalRef.current = setInterval(() => {
      setProgress((p) => {
        const next = p - step;
        if (next <= 0) {
          if (intervalRef.current) {
            clearInterval(intervalRef.current);
          }
          return 0;
        }
        return next;
      });
    }, TICK_MS);
    timeoutRef.current = setTimeout(onRedirect, REDIRECT_DELAY_MS);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [onRedirect]);

  return (
    <DialogContent
      ref={dialogRef}
      tabIndex={-1}
      showCloseButton={false}
      overlayClassName="z-[9998] bg-black/60"
      className="z-[9999] max-w-[400px] border-0 bg-transparent p-0 shadow-none"
      onOpenAutoFocus={(event) => {
        event.preventDefault();
        dialogRef.current?.focus();
      }}
      onEscapeKeyDown={(event) => event.preventDefault()}
      onPointerDownOutside={(event) => event.preventDefault()}
    >
      <DialogTitle className="sr-only">
        {title} {username}
      </DialogTitle>
      <DialogDescription className="sr-only">{subtitle}</DialogDescription>

      {/* Card */}
      <div
        className="auth-redirect-animation relative z-10 w-full max-w-[400px] overflow-hidden rounded-3xl shadow-lg"
        style={{
          animation: prefersReducedMotion
            ? "none"
            : "authModalIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.05s both",
          boxShadow:
            "0 32px 80px -12px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.08)",
        }}
      >
        {/* ── Gradient hero header ── */}
        <div
          className="relative flex flex-col items-center pt-9 pb-16 overflow-hidden"
          style={{
            background:
              "hsl(var(--brand-orange-strong))",
          }}
        >
          {/* RijVia wordmark */}
          <p className="relative z-10 text-xs font-bold text-white mb-5 select-none">
            RijVia
          </p>

          {/* Pulsing ring + SVG checkmark — overlaps header/body boundary */}
          <div className="relative z-10 mb-[-58px]">
            {/* Outer pulse ring */}
            <span
              aria-hidden="true"
              className="auth-redirect-animation absolute inset-[-10px] rounded-full"
              style={{
                background:
                  "radial-gradient(circle, rgba(255,255,255,0.18) 0%, transparent 70%)",
                animation: prefersReducedMotion
                  ? "none"
                  : "authPulse 2s ease-in-out 0.8s infinite",
              }}
            />
            {/* White circle container */}
            <div
              className="relative w-[104px] h-[104px] rounded-full bg-white flex items-center justify-center"
              style={{
                boxShadow:
                  "0 8px 32px rgba(0,0,0,0.22), 0 0 0 4px rgba(255,255,255,0.25)",
              }}
            >
              <svg
                viewBox="0 0 52 52"
                className="w-[58px] h-[58px]"
                aria-hidden="true"
                fill="none"
              >
                {/* Ring */}
                <circle
                  cx="26"
                  cy="26"
                  r="22"
                  stroke="#10b981"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: "138",
                    strokeDashoffset: "138",
                    animation: prefersReducedMotion
                      ? "none"
                      : "authCircleDraw 0.55s ease 0.25s forwards",
                  }}
                  className="auth-redirect-animation"
                />
                {/* Check */}
                <path
                  d="M15 26.5l7.5 7.5 14.5-15"
                  stroke="#10b981"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    strokeDasharray: "44",
                    strokeDashoffset: "44",
                    animation: prefersReducedMotion
                      ? "none"
                      : "authCheckDraw 0.3s ease 0.72s forwards",
                  }}
                  className="auth-redirect-animation"
                />
              </svg>
            </div>
          </div>
        </div>

        {/* ── White body ── */}
        <div className="bg-card text-center px-8 pt-[72px] pb-7">
          {/* Title */}
          <p className="text-sm font-medium text-muted-foreground mb-1 tracking-wide">
            {title}
          </p>
          <h2
            className="font-semibold leading-tight mb-1 text-primary"
            style={{ fontSize: "2rem" }}
          >
            {username}
          </h2>
          <p className="text-sm text-muted-foreground mt-2.5 mb-7">
            {subtitle}
          </p>

          {/* Divider */}
          <div className="h-px bg-border/60 mb-5" />

          {/* Progress */}
          <div className="space-y-2.5">
            <div
              role="progressbar"
              aria-label={redirectingText}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              className="h-1.5 rounded-full overflow-hidden"
              style={{ background: "hsl(var(--muted))" }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progress}%`,
                  background:
                    "hsl(var(--brand-orange-strong))",
                  transition: prefersReducedMotion
                    ? "none"
                    : `width ${TICK_MS}ms linear`,
                }}
              />
            </div>
            <p
              aria-live="polite"
              className="text-xs text-muted-foreground flex items-center justify-center gap-1.5"
            >
              <LayoutDashboard
                className="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              {redirectingText}
            </p>
          </div>
        </div>
      </div>
    </DialogContent>
  );
}

// ─── Component ───────────────────────────────────────────

export function AuthSuccessModal(props: AuthSuccessModalProps) {
  return (
    <Dialog open={props.isOpen} onOpenChange={() => {}}>
      {props.isOpen ? <AuthSuccessModalContent {...props} /> : null}
    </Dialog>
  );
}
