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
 * Orkestrasi animasi GSAP 120fps untuk landing page:
 * - GPU-accelerated transforms (`force3D: true`, `willChange`)
 * - Menonaktifkan CSS transition selama tween agar tidak bentrok frame-by-frame
 * - Menghormati `prefers-reduced-motion`
 */
export function LandingGsapWrapper({ children }: LandingGsapWrapperProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      gsap.config({ force3D: true });
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cleanProps = "transform,opacity,transition,willChange";

        // 1. Hero Entrance Timeline (120fps GPU-composited)
        const heroTl = gsap.timeline({
          defaults: {
            ease: "expo.out",
            force3D: true,
            transition: "none",
            willChange: "transform, opacity",
            clearProps: cleanProps,
          },
        });

        heroTl
          .from('[data-gsap="hero-bg"]', {
            scale: 1.05,
            duration: 1.1,
            ease: "power2.out",
          })
          .from(
            '[data-gsap="hero-badge"]',
            { y: 14, opacity: 0, duration: 0.55 },
            0.04
          )
          .from(
            '[data-gsap="hero-line"]',
            { y: 32, opacity: 0, duration: 0.75, stagger: 0.065 },
            0.1
          )
          .from(
            '[data-gsap="hero-copy"]',
            { y: 18, opacity: 0, duration: 0.6, stagger: 0.06 },
            0.3
          )
          .from(
            '[data-gsap="hero-cta"]',
            { y: 14, opacity: 0, scale: 0.97, duration: 0.55, stagger: 0.06 },
            0.42
          )
          .from(
            '[data-gsap="hero-social"]',
            { y: 12, opacity: 0, duration: 0.5 },
            0.5
          )
          .from(
            '[data-gsap="hero-bdc-tile"]',
            {
              scale: 0.72,
              rotation: -6,
              opacity: 0,
              duration: 0.55,
              stagger: 0.055,
              ease: "back.out(1.6)",
            },
            0.5
          );

        // 2. Hero Background 1:1 Frame-Locked Parallax (tanpa scrub lag & tanpa repaint opacity)
        const heroSection = rootRef.current?.querySelector("#hero");
        const heroBg = rootRef.current?.querySelector('[data-gsap="hero-bg"]');
        if (heroSection && heroBg) {
          gsap.to(heroBg, {
            yPercent: 10,
            ease: "none",
            force3D: true,
            scrollTrigger: {
              trigger: heroSection,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }

        // 3. Section Headers Reveal
        gsap.utils.toArray<HTMLElement>('[data-gsap="section-header"]').forEach((header) => {
          gsap.from(header, {
            y: 20,
            opacity: 0,
            duration: 0.7,
            ease: "expo.out",
            force3D: true,
            transition: "none",
            willChange: "transform, opacity",
            clearProps: cleanProps,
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
            y: 26,
            opacity: 0,
            scale: 0.985,
            duration: 0.7,
            stagger: 0.075,
            ease: "expo.out",
            force3D: true,
            transition: "none",
            willChange: "transform, opacity",
            clearProps: cleanProps,
            scrollTrigger: {
              trigger: group,
              start: "top 86%",
              once: true,
            },
          });
        });

        // 5. Single Reveal Blocks (CTA)
        gsap.utils.toArray<HTMLElement>('[data-gsap="reveal-single"]').forEach((el) => {
          gsap.from(el, {
            y: 22,
            opacity: 0,
            duration: 0.75,
            ease: "expo.out",
            force3D: true,
            transition: "none",
            willChange: "transform, opacity",
            clearProps: cleanProps,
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
            duration: 1.0,
            ease: "expo.out",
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
