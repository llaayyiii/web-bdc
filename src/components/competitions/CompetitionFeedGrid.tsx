"use client";

import { useEffect, useState } from "react";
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
      {variant === "feed-only" ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {competitions.map((competition) => (
            <button
              key={competition.id}
              type="button"
              onClick={() => setSelected(competition)}
              aria-label={`Lihat detail ${competition.title}`}
              className="group relative aspect-[4/5] w-full rounded-2xl overflow-hidden border border-[#d9dfd7] bg-[#0f172a] text-left shadow-sm hover:shadow-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-bdc-blue"
            >
              {competition.image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={competition.image_url}
                  alt={competition.title}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                />
              ) : (
                <div className="w-full h-full bg-bdc-navy flex flex-col items-center justify-center p-4 text-center gap-3">
                  <Trophy className="w-10 h-10 text-bdc-yellow" />
                  <span className="font-space text-xs sm:text-sm font-bold text-white line-clamp-3">
                    {competition.title}
                  </span>
                </div>
              )}

              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3 sm:p-4">
                <p className="font-space text-xs sm:text-sm font-bold text-white line-clamp-2">
                  {competition.title}
                </p>
                <span className="font-mono text-[10px] text-bdc-yellow mt-0.5">
                  Klik untuk lihat detail →
                </span>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
          {competitions.map((competition) => {
            const isExpired = expiredSet.has(competition.id);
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
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={competition.image_url}
                    alt={competition.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="w-full h-full bg-bdc-navy flex flex-col items-center justify-center p-4 text-center gap-3">
                    <Trophy className="w-10 h-10 text-bdc-yellow" />
                    <span className="font-space text-xs sm:text-sm font-bold text-white line-clamp-3">
                      {competition.title}
                    </span>
                  </div>
                )}

                <div className="absolute top-2.5 left-2.5">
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

                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex flex-col justify-end p-3 sm:p-4">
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
      )}

      {/* Modal Detail ala Instagram */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelected(null)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="competition-modal-title"
        >
          <div
            className="relative w-full max-w-5xl max-h-[92vh] bg-[#fffefa] rounded-2xl overflow-hidden shadow-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Kiri: Poster / Gambar penuh */}
            <div className="bg-slate-950 flex items-center justify-center relative max-h-[48vh] md:max-h-[92vh] min-h-[240px] md:min-h-[520px] overflow-hidden">
              {selected.image_url ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={selected.image_url}
                  alt={selected.title}
                  className="w-full h-full max-h-[48vh] md:max-h-[92vh] object-contain"
                />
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
            <div className="flex flex-col max-h-[44vh] md:max-h-[92vh] bg-[#fffefa] border-t md:border-t-0 md:border-l border-slate-200">
              {/* Header */}
              <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-bdc-navy text-bdc-yellow font-pixel font-black text-[11px] flex items-center justify-center shrink-0">
                    BDC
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
              <div className="p-4 sm:p-5 overflow-y-auto flex-1 space-y-3">
                <h3
                  id="competition-modal-title"
                  className="font-space text-base font-bold text-bdc-midnight leading-snug"
                >
                  {selected.title}
                </h3>
                {selected.description ? (
                  <p className="text-xs sm:text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                    {selected.description}
                  </p>
                ) : (
                  <p className="text-xs text-slate-400 italic">
                    Belum ada deskripsi tambahan. Klik Buka Lomba untuk melihat detail resmi.
                  </p>
                )}
              </div>

              {/* Action bar */}
              <div className="px-4 py-3 border-t border-slate-200 bg-slate-50/80 flex flex-wrap items-center gap-2 shrink-0">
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
        </div>
      )}
    </>
  );
}
