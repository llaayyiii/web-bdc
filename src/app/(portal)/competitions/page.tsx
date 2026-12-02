import { hydrateFromDb } from "@/lib/data/db";
import { bdcStore, deriveCompetitionStatus } from "@/lib/data/store";
import { BdcDots } from "@/components/ui/BdcDots";
import { CompetitionFeedGrid } from "@/components/competitions/CompetitionFeedGrid";
import {
  Trophy,
  CalendarDays,
  Megaphone,
} from "lucide-react";

export default async function CompetitionsPage() {
  await hydrateFromDb();

  const all = bdcStore.getCompetitions();
  const ongoing = all.filter((c) => deriveCompetitionStatus(c) === "ongoing");
  const expired = all.filter((c) => deriveCompetitionStatus(c) === "expired");

  return (
    <div className="space-y-8 font-sans">
      {/* 1. Page Header (GDGoC dash-intro style) */}
      <div className="space-y-3 pb-4 border-b border-[#d9dfd7]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-bdc-blue uppercase tracking-widest">
                [ 05 // INFO LOMBA &amp; EVENT KOMUNITAS ]
              </span>
              <BdcDots size="sm" />
            </div>

            <h1 className="font-pixel text-4xl sm:text-5xl text-bdc-midnight tracking-tight">
              Info Lomba &amp; Event
            </h1>

            <p className="text-xs sm:text-sm text-slate-600 max-w-xl leading-relaxed">
              Kurasi lomba, kompetisi, dan event pilihan Business Dev Club UTDI — lengkap dengan
              tautan resmi, batas waktu pendaftaran, dan guidebook yang bisa diunduh.
            </p>
          </div>
        </div>
      </div>

      {/* 2. Lomba aktif */}
      {ongoing.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Megaphone className="w-4 h-4 text-bdc-blue" />
            <h2 className="font-space text-sm font-bold text-bdc-midnight uppercase tracking-wide">
              Masih Dibuka ({ongoing.length})
            </h2>
            <div className="flex-1 h-px bg-[#d9dfd7]" />
          </div>
          <CompetitionFeedGrid competitions={ongoing} variant="cards" />
        </section>
      )}

      {/* 3. Lomba kadaluarsa */}
      {expired.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-slate-400" />
            <h2 className="font-space text-sm font-bold text-slate-500 uppercase tracking-wide">
              Kadaluarsa / Ditutup ({expired.length})
            </h2>
            <div className="flex-1 h-px bg-[#d9dfd7]" />
          </div>
          <CompetitionFeedGrid
            competitions={expired}
            expiredIds={expired.map((c) => c.id)}
            variant="cards"
          />
        </section>
      )}

      {/* 4. Empty state */}
      {all.length === 0 && (
        <div className="bg-[#fffefa] rounded-2xl border border-slate-300 p-12 text-center shadow-retro-sm">
          <Trophy className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <h3 className="font-space text-base font-bold text-bdc-midnight">
            Belum ada info lomba
          </h3>
          <p className="text-xs text-slate-500 mt-1 font-sans">
            Admin BDC sedang mengkurasi lomba &amp; event terbaru. Silakan cek kembali nanti.
          </p>
        </div>
      )}
    </div>
  );
}
