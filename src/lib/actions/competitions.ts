"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "./auth";
import { bdcStore } from "../data/store";
import { hydrateFromDb } from "../data/db";
import { createAdminClient } from "../supabase/admin";
import { Competition } from "../types/database";
import { fetchPublicHtml } from "../security/public-html";

export interface CompetitionResult {
  success: boolean;
  message: string;
  competition?: Competition;
}

export interface LinkMetadataResult {
  success: boolean;
  message: string;
  title?: string;
  description?: string;
  image?: string;
}

export interface SignedUploadResult {
  success: boolean;
  message: string;
  path?: string;
  token?: string;
  publicUrl?: string;
}

/** Hanya admin / instruktur yang boleh mengelola info lomba. */
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "instructor")) {
    throw new Error("Akses ditolak: Hanya admin atau instruktur yang diizinkan.");
  }
  await hydrateFromDb();
  return user;
}

/** Ekstensi file guidebook & poster yang diizinkan diunggah. */
const GUIDEBOOK_EXTENSIONS = ["pdf", "doc", "docx", "ppt", "pptx", "txt", "zip"];
const POSTER_EXTENSIONS = ["jpg", "jpeg", "png", "webp"];

function validateUrl(raw: string): string | null {
  const clean = (raw || "").trim();
  if (!clean) return "Tautan lomba wajib diisi.";
  try {
    const parsed = new URL(clean);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return "Tautan harus diawali https:// atau http://.";
    }
  } catch {
    return "Format tautan tidak valid. Gunakan URL lengkap (https://...).";
  }
  return null;
}

/**
 * Mengambil seluruh info lomba dari database (dipakai halaman admin).
 */
export async function adminGetAllCompetitionsAction(): Promise<Competition[]> {
  await requireAdmin();
  return bdcStore.getCompetitions();
}

interface CompetitionPayloadInput {
  title: string;
  description: string;
  url: string;
  image_url?: string | null;
  guidebook_name?: string | null;
  guidebook_path?: string | null;
  expires_at?: string | null;
}

function validateCompetitionInput(input: CompetitionPayloadInput): {
  error?: string;
  data?: {
    title: string;
    description: string;
    url: string;
    image_url: string | null;
    guidebook_name: string | null;
    guidebook_path: string | null;
    expires_at: string | null;
  };
} {
  const title = (input.title || "").trim();
  if (!title) return { error: "Nama lomba / event wajib diisi." };

  const urlError = validateUrl(input.url);
  if (urlError) return { error: urlError };

  let expiresAt: string | null = null;
  if ((input.expires_at || "").trim()) {
    const parsed = new Date(input.expires_at!);
    if (isNaN(parsed.getTime())) {
      return { error: "Tanggal batas waktu tidak valid." };
    }
    expiresAt = parsed.toISOString();
  }

  if (input.guidebook_path) {
    const ext = input.guidebook_path.split(".").pop()?.toLowerCase() || "";
    if (!GUIDEBOOK_EXTENSIONS.includes(ext)) {
      return {
        error: `Format guidebook tidak didukung. Gunakan: ${GUIDEBOOK_EXTENSIONS.join(", ")}.`,
      };
    }
  }

  return {
    data: {
      title,
      description: (input.description || "").trim(),
      url: input.url.trim(),
      image_url: (input.image_url || "").trim() || null,
      guidebook_name: (input.guidebook_name || "").trim() || null,
      guidebook_path: (input.guidebook_path || "").trim() || null,
      expires_at: expiresAt,
    },
  };
}

/**
 * Menerbitkan info lomba / event baru ke portal mahasiswa.
 * Menyimpan ke store lalu meng-upsert ke tabel `competitions`.
 */
export async function adminCreateCompetitionAction(
  input: CompetitionPayloadInput
): Promise<CompetitionResult> {
  await requireAdmin();

  const validated = validateCompetitionInput(input);
  if (validated.error || !validated.data) {
    return { success: false, message: validated.error || "Input tidak valid." };
  }

  const newCompetition = bdcStore.createCompetition(validated.data);

  const supabaseAdmin = createAdminClient();
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin.from("competitions").upsert({
      id: newCompetition.id,
      title: newCompetition.title,
      description: newCompetition.description,
      url: newCompetition.url,
      image_url: newCompetition.image_url,
      guidebook_name: newCompetition.guidebook_name,
      guidebook_path: newCompetition.guidebook_path,
      expires_at: newCompetition.expires_at,
      created_at: newCompetition.created_at,
    });
    if (error) {
      console.warn("Sinkronisasi lomba ke Supabase:", error.message);
      return {
        success: false,
        message: `Gagal menyimpan ke database: ${error.message}`,
      };
    }
  }

  revalidatePath("/");
  revalidatePath("/admin/competitions");
  revalidatePath("/competitions");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Info lomba "${validated.data.title}" berhasil diterbitkan ke portal.`,
    competition: newCompetition,
  };
}

/**
 * Memperbarui info lomba / event yang sudah terbit berdasarkan ID.
 */
export async function adminUpdateCompetitionAction(
  id: string,
  input: CompetitionPayloadInput
): Promise<CompetitionResult> {
  await requireAdmin();

  const existing = bdcStore.getCompetitionById(id);
  if (!existing) {
    return { success: false, message: "Info lomba tidak ditemukan." };
  }

  const validated = validateCompetitionInput(input);
  if (validated.error || !validated.data) {
    return { success: false, message: validated.error || "Input tidak valid." };
  }

  const supabaseAdmin = createAdminClient();
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin
      .from("competitions")
      .update(validated.data)
      .eq("id", id);

    if (error) {
      console.warn("Pembaruan lomba di Supabase:", error.message);
      return {
        success: false,
        message: `Gagal memperbarui database: ${error.message}`,
      };
    }

    if (existing.guidebook_path && existing.guidebook_path !== validated.data.guidebook_path) {
      try {
        await supabaseAdmin.storage.from("guidebooks").remove([existing.guidebook_path]);
      } catch (err) {
        console.warn("Gagal menghapus guidebook lama:", err);
      }
    }
  }

  const updated = bdcStore.updateCompetition(id, validated.data);

  revalidatePath("/");
  revalidatePath("/admin/competitions");
  revalidatePath("/competitions");
  revalidatePath("/dashboard");

  return {
    success: true,
    message: `Info lomba "${validated.data.title}" berhasil diperbarui.`,
    competition: updated || undefined,
  };
}

/**
 * Menghapus info lomba beserta file guidebook-nya (bila ada).
 */
export async function adminDeleteCompetitionAction(id: string): Promise<CompetitionResult> {
  await requireAdmin();

  const existing = bdcStore.getCompetitionById(id);
  if (!existing) {
    return { success: false, message: "Info lomba tidak ditemukan." };
  }

  const supabaseAdmin = createAdminClient();
  if (supabaseAdmin) {
    // Hapus file guidebook dari Storage (best-effort, bukan blokir)
    if (existing.guidebook_path) {
      try {
        await supabaseAdmin.storage.from("guidebooks").remove([existing.guidebook_path]);
      } catch (err) {
        console.warn("Gagal menghapus file guidebook:", err);
      }
    }

    const { error } = await supabaseAdmin.from("competitions").delete().eq("id", id);
    if (error) {
      console.warn("Penghapusan lomba di Supabase:", error.message);
      return { success: false, message: `Gagal menghapus dari database: ${error.message}` };
    }
  }

  bdcStore.deleteCompetition(id);

  revalidatePath("/");
  revalidatePath("/admin/competitions");
  revalidatePath("/competitions");
  revalidatePath("/dashboard");

  return { success: true, message: `Info lomba "${existing.title}" dihapus.` };
}

/**
 * Membaca metadata Open Graph (nama, deskripsi, gambar) dari sebuah tautan
 * di server — sama seperti pratinjau share WhatsApp. Dipakai form admin
 * untuk mengisi otomatis nama & gambar lomba dari URL yang ditempel.
 */
export async function fetchLinkMetadataAction(url: string): Promise<LinkMetadataResult> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "instructor")) {
    return { success: false, message: "Akses ditolak." };
  }

  const urlError = validateUrl(url);
  if (urlError) {
    return { success: false, message: urlError };
  }

  try {
    const res = await fetchPublicHtml(url.trim());

    if (res.status < 200 || res.status >= 300) {
      return {
        success: false,
        message: `Halaman target merespons HTTP ${res.status}. Isi nama & gambar secara manual.`,
      };
    }

    // Baca maksimal 512 KB pertama — cukup untuk <head> berisi tag OG
    const html = res.html;
    const base = new URL(res.url);

    const title =
      getMetaContent(html, "og:title") ||
      getMetaContent(html, "twitter:title") ||
      extractTitle(html);
    const description =
      getMetaContent(html, "og:description") ||
      getMetaContent(html, "description") ||
      getMetaContent(html, "twitter:description");
    const rawImage =
      getMetaContent(html, "og:image") ||
      getMetaContent(html, "og:image:url") ||
      getMetaContent(html, "twitter:image");

    let image: string | undefined;
    if (rawImage) {
      try {
        image = new URL(decodeEntities(rawImage), base).toString();
      } catch {
        image = undefined;
      }
    }

    if (!title && !image) {
      return {
        success: false,
        message:
          "Situs tersebut tidak menyediakan pratinjau (mungkin memblokir bot). Isi nama & gambar secara manual.",
      };
    }

    return {
      success: true,
      message: "Metadata berhasil dibaca dari tautan.",
      title: title || undefined,
      description: description || undefined,
      image,
    };
  } catch (err) {
    const timedOut = err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError");
    return {
      success: false,
      message: timedOut
        ? "Situs tidak merespons dalam 8 detik. Isi nama & gambar secara manual."
        : "Gagal membaca halaman tautan. Isi nama & gambar secara manual.",
    };
  }
}

async function createStorageUpload(
  filename: string,
  allowedExts: string[],
  prefix: string
): Promise<SignedUploadResult> {
  await requireAdmin();

  const cleanName = (filename || "").trim().replace(/[/\\]/g, "_");
  const ext = cleanName.split(".").pop()?.toLowerCase() || "";
  if (!allowedExts.includes(ext)) {
    return {
      success: false,
      message: `Format file tidak didukung. Gunakan: ${allowedExts.join(", ")}.`,
    };
  }

  const supabaseAdmin = createAdminClient();
  if (!supabaseAdmin) {
    return { success: false, message: "Storage tidak terkonfigurasi." };
  }

  const path = `${prefix}-${Date.now()}-${cleanName.replace(/[^a-zA-Z0-9._-]/g, "-")}`;
  const { data, error } = await supabaseAdmin.storage.from("guidebooks").createSignedUploadUrl(path);
  if (error || !data?.token) {
    return { success: false, message: `Gagal menyiapkan unggahan: ${error?.message || "tidak diketahui"}` };
  }

  const { data: pub } = supabaseAdmin.storage.from("guidebooks").getPublicUrl(path);

  return {
    success: true,
    message: "Signed upload URL siap.",
    path,
    token: data.token,
    publicUrl: pub.publicUrl,
  };
}

/**
 * Membuat signed upload URL untuk file guidebook. File diunggah langsung
 * dari browser ke Supabase Storage (melewati batas payload 4.5MB Vercel);
 * server hanya menerima metadata nama file.
 */
export async function createGuidebookUploadAction(
  filename: string
): Promise<SignedUploadResult> {
  return createStorageUpload(filename, GUIDEBOOK_EXTENSIONS, "comp");
}

/**
 * Membuat signed upload URL untuk gambar poster lomba (jpg/jpeg/png/webp).
 */
export async function createPosterUploadAction(
  filename: string
): Promise<SignedUploadResult> {
  return createStorageUpload(filename, POSTER_EXTENSIONS, "poster");
}

/** Membersihkan file guidebook yang diunggah tapi batal dipakai. */
export async function removeGuidebookFileAction(path: string): Promise<{ success: boolean }> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "instructor")) {
    return { success: false };
  }
  if (!path || path.includes("..")) return { success: false };

  const supabaseAdmin = createAdminClient();
  if (!supabaseAdmin) return { success: false };
  try {
    await supabaseAdmin.storage.from("guidebooks").remove([path]);
    return { success: true };
  } catch {
    return { success: false };
  }
}

function decodeEntities(value: string): string {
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

/** Cari konten meta berdasarkan property/name (dua arah urutan atribut). */
function getMetaContent(html: string, key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const patterns = [
    new RegExp(
      `<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`,
      "i"
    ),
    new RegExp(
      `<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`,
      "i"
    ),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1].trim());
  }
  return null;
}

function extractTitle(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1] ? decodeEntities(match[1].trim()) : null;
}
