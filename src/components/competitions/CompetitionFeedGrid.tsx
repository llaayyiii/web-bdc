"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ExternalLink, FileDown, Trophy, X } from "lucide-react";
import type { Competition } from "@/lib/types/database";

interface CompetitionFeedGridProps {
  competitions: Competition[];
  expiredIds?: string[];
  variant?: "feed-only" | "cards";
}

function guidebookUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  return `${base}/storage/v1/object/public/guidebooks/${encodeURIComponent(path)}`;
}

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function renderFormattedText(raw: string) {
  const text = decodeHtmlEntities(raw);
  const urlRegex = /(https?:\/\/[^\s<>"']+)/g;
  const parts = text.split(urlRegex);
  return parts.map((part, idx) => {
    if (/^https?:\/\//.test(part)) {
      return (
        <a
          key={idx}
          href={part}
          target="_blank"
          rel="noopener noreferrer"
          className="text-bdc-blue hover:text-bdc-navy underline break-all"
        >
          {part}
        </a>
      );
    }
    return <span key={idx}>{part}</span>;
  });
}

function formatDeadlineWib(deadline?: string | null): string | null {
  if (!deadline) return null;
  return (
    new Date(deadline).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }) + " WIB"
  );
}

export function CompetitionFeedGrid({
  competitions,
  expiredIds = [],
  variant = "feed-only",
}: CompetitionFeedGridProps) {
  const [selected, setSelected] = useState<Competition | null>(null);
  const expiredSet = new Set(expiredIds);

  useEffect(() => {
    if (!selected) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [selected]);

  const selectedExpired = selected ? expiredSet.has(selected.id) : false;
  const selectedDeadline = selected ? formatDeadlineWib(selected.expires_at) : null;

  return (
    <>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
        {competitions.map((competition) => {
          const isExpired = variant === "cards" && expiredSet.has(competition.id);
          return (
            <button
              key={competition.id}
              type="button"
              onClick={() => setSelected(competition)}
              aria-label={`Lihat detail ${competition.title}`}
              className={`group relative aspect-[4/5] w-full rounded-2xl overflow-hidden border border-[#d9dfd7] bg-[#0f172a] text-left shadow-sm hover:shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-bdc-blue ${
                isExpired ? "opacity-65" : ""
              }`}
            >
              {competition.image_url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={competition.image_url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-35 pointer-events-none"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={competition.image_url}
                    alt={competition.title}
                    className="relative z-10 w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </>
              ) : (
                <div className="w-full h-full bg-bdc-navy flex flex-col items-center justify-center p-4 text-center gap-3">
                  <Trophy className="w-10 h-10 text-bdc-yellow" />
                  <span className="font-space text-xs sm:text-sm font-bold text-white line-clamp-3">
                    {competition.title}
                  </span>
                </div>
              )}

              {variant === "cards" && (
                <div className="absolute top-2.5 left-2.5 z-20">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border backdrop-blur-sm ${
                      isExpired
                        ? "bg-slate-900/75 border-slate-500 text-slate-200"
                        : "bg-emerald-950/75 border-emerald-400/60 text-emerald-200"
                    }`}
                  >
                    {isExpired ? "Kadaluarsa" : "Masih Dibuka"}
                  </span>
                </div>
              )}

              <div className="absolute inset-0 z-20 bg-gradient-to-t from-black/75 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3 sm:p-4">
                <p className="font-space text-xs sm:text-sm font-bold text-white line-clamp-2">
                  {competition.title}
                </p>
                <span className="font-mono text-[10px] text-bdc-yellow mt-0.5">
                  Klik untuk lihat detail →
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Modal Detail ala Instagram — dirender via Portal di document.body agar selalu di atas navbar */}
      {selected &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
            onClick={() => setSelected(null)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="competition-modal-title"
          >
          <div
            className="relative w-full max-w-4xl max-h-[90vh] bg-[#fffefa] rounded-2xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col md:flex-row"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Kiri: Poster 4:5 pas tanpa bar hitam samping */}
            <div className="relative bg-slate-950 w-full md:w-[420px] lg:w-[460px] shrink-0 aspect-[4/5] max-h-[45vh] md:max-h-[90vh] flex items-center justify-center overflow-hidden">
              {selected.image_url ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selected.image_url}
                    alt=""
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-40 pointer-events-none"
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selected.image_url}
                    alt={selected.title}
                    className="relative z-10 w-full h-full object-contain"
                  />
                </>
              ) : (
                <div className="flex flex-col items-center justify-center p-8 text-center gap-3">
                  <Trophy className="w-16 h-16 text-bdc-yellow" />
                  <p className="font-space text-sm font-bold text-white max-w-xs">
                    {selected.title}
                  </p>
                </div>
              )}
            </div>

            {/* Kanan: Header akun + Caption panjang + Tombol Aksi */}
            <div className="flex-1 min-w-0 min-h-0 flex flex-col max-h-[45vh] md:max-h-[90vh] bg-[#fffefa] border-t md:border-t-0 md:border-l border-slate-200">
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0 bg-[#fffefa]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-[#fffefa] border border-slate-200 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow-xs">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/logo.svg"
                      alt="BDC"
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-space text-xs font-bold text-bdc-midnight truncate">
                        Info Lomba BDC
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase border ${
                          selectedExpired
                            ? "bg-slate-100 border-slate-300 text-slate-500"
                            : "bg-emerald-50 border-emerald-300 text-emerald-700"
                        }`}
                      >
                        {selectedExpired ? "Kadaluarsa" : "Masih Dibuka"}
                      </span>
                    </div>
                    {selectedDeadline && (
                      <p className="font-mono text-[10px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <CalendarDays className="w-3 h-3 shrink-0" />
                        <span>Batas: {selectedDeadline}</span>
                      </p>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Tutup detail lomba"
                  className="p-1.5 rounded-lg text-slate-500 hover:text-bdc-midnight hover:bg-slate-100 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Caption */}
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-3 bg-[#fffefa]">
                <h3
                  id="competition-modal-title"
                  className="font-space text-base font-bold text-bdc-midnight leading-snug"
                >
                  {decodeHtmlEntities(selected.title)}
                </h3>
                {selected.description ? (
                  <div className="text-xs sm:text-[13px] text-slate-700 whitespace-pre-line leading-relaxed">
                    {renderFormattedText(selected.description)}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    Belum ada deskripsi tambahan. Klik Buka Lomba untuk melihat detail resmi.
                  </p>
                )}
              </div>

              {/* Action bar */}
              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center gap-2 shrink-0">
                <a
                  href={selected.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="retro-btn px-4 py-2 rounded-xl bg-bdc-navy hover:bg-bdc-midnight text-white text-xs font-bold transition-all shadow-retro-sm flex items-center gap-1.5 font-space"
                >
                  <span>Buka Lomba</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                {selected.guidebook_path && (
                  <a
                    href={guidebookUrl(selected.guidebook_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="retro-btn px-4 py-2 rounded-xl bg-[#fffefa] text-bdc-midnight border border-bdc-midnight text-xs font-bold transition-all shadow-retro-sm flex items-center gap-1.5 font-space hover:bg-[#fff8e6]"
                  >
                    <FileDown className="w-3.5 h-3.5 text-bdc-blue" />
                    <span>Guidebook</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
