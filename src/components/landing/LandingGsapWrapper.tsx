"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

interface LandingGsapWrapperProps {
  children: ReactNode;
}

/**
 * Orkestrasi animasi GSAP untuk landing page (Hero timeline, parallax latar,
 * scroll-triggered stagger cards, dan counter angka) dengan cleanup otomatis
 * via useGSAP serta dukungan prefers-reduced-motion.
 */
export function LandingGsapWrapper({ children }: LandingGsapWrapperProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. Hero Entrance Timeline
        const heroTl = gsap.timeline({
          defaults: { ease: "power3.out", clearProps: "transform,opacity" },
        });

        heroTl
          .from('[data-gsap="hero-bg"]', {
            scale: 1.07,
            opacity: 0.7,
            duration: 1.2,
            ease: "power2.out",
          })
          .from(
            '[data-gsap="hero-badge"]',
            { y: 16, opacity: 0, duration: 0.45 },
            0.05
          )
          .from(
            '[data-gsap="hero-line"]',
            { y: 36, opacity: 0, duration: 0.65, stagger: 0.08 },
            0.15
          )
          .from(
            '[data-gsap="hero-copy"]',
            { y: 20, opacity: 0, duration: 0.5, stagger: 0.08 },
            0.4
          )
          .from(
            '[data-gsap="hero-cta"]',
            { y: 16, opacity: 0, scale: 0.96, duration: 0.45, stagger: 0.08 },
            0.55
          )
          .from(
            '[data-gsap="hero-social"]',
            { y: 14, opacity: 0, duration: 0.45 },
            0.65
          )
          .from(
            '[data-gsap="hero-bdc-tile"]',
            {
              scale: 0.65,
              rotation: -8,
              opacity: 0,
              duration: 0.45,
              stagger: 0.07,
              ease: "back.out(1.7)",
            },
            0.65
          );

        // 2. Hero Background Subtle Scroll Parallax
        const heroSection = rootRef.current?.querySelector("#hero");
        const heroBg = rootRef.current?.querySelector('[data-gsap="hero-bg"]');
        if (heroSection && heroBg) {
          gsap.to(heroBg, {
            yPercent: 10,
            ease: "none",
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: 1,
            },
          });
        }

        // 3. Section Headers Reveal
        gsap.utils.toArray<HTMLElement>('[data-gsap="section-header"]').forEach((header) => {
          gsap.from(header, {
            y: 24,
            opacity: 0,
            duration: 0.6,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: header,
              start: "top 88%",
              once: true,
            },
          });
        });

        // 4. Staggered Card Groups Reveal
        gsap.utils.toArray<HTMLElement>('[data-gsap="reveal-group"]').forEach((group) => {
          const cards = group.querySelectorAll('[data-gsap="reveal-card"]');
          if (cards.length === 0) return;

          gsap.from(cards, {
            y: 30,
            opacity: 0,
            scale: 0.98,
            duration: 0.6,
            stagger: 0.1,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: group,
              start: "top 86%",
              once: true,
            },
          });
        });

        // 5. Single Reveal Blocks (e.g., Banner, CTA)
        gsap.utils.toArray<HTMLElement>('[data-gsap="reveal-single"]').forEach((el) => {
          gsap.from(el, {
            y: 26,
            opacity: 0,
            duration: 0.65,
            ease: "power2.out",
            clearProps: "transform,opacity",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          });
        });

        // 6. Animated Numeric Counters
        gsap.utils.toArray<HTMLElement>('[data-gsap="counter"]').forEach((counterEl) => {
          const rawTarget = Number(counterEl.dataset.countTarget || "0");
          if (!Number.isFinite(rawTarget) || rawTarget <= 0) return;

          const state = { value: 0 };
          gsap.to(state, {
            value: rawTarget,
            duration: 1.2,
            ease: "power2.out",
            scrollTrigger: {
              trigger: counterEl,
              start: "top 90%",
              once: true,
            },
            onUpdate: () => {
              counterEl.textContent = Math.round(state.value).toLocaleString("id-ID");
            },
          });
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef }
  );

  return <div ref={rootRef}>{children}</div>;
}
