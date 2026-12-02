import { Trophy } from "lucide-react";

interface CompetitionThumbnailProps {
  imageUrl?: string | null;
  title: string;
}

/**
 * Thumbnail poster/banner lomba dengan rasio 16:10 dan object-contain
 * agar teks poster tidak terpotong di berbagai rasio gambar.
 */
export function CompetitionThumbnail({ imageUrl, title }: CompetitionThumbnailProps) {
  if (!imageUrl) {
    return (
      <div className="aspect-[16/10] bg-bdc-navy flex items-center justify-center border-b border-bdc-midnight">
        <Trophy className="w-12 h-12 text-bdc-yellow" />
      </div>
    );
  }

  return (
    <div className="relative aspect-[16/10] bg-slate-900/5 overflow-hidden border-b border-slate-200 flex items-center justify-center p-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover blur-xl scale-110 opacity-30 pointer-events-none"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl}
        alt={title}
        className="relative z-10 max-h-full max-w-full object-contain rounded-lg transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
