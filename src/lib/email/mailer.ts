import nodemailer from "nodemailer";
import type { MeetSession } from "../types/database";
import { normalizeHttpUrl } from "../security/urls";

export interface EmailRecipient {
  email: string;
  full_name: string;
}

export interface BatchSendResult {
  configured: boolean;
  sent: number;
  failed: number;
}

interface SmtpConfig {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  from: string;
}

function getSmtpConfig(): SmtpConfig | null {
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS?.trim();
  if (!user || !pass) return null;

  const host = process.env.SMTP_HOST?.trim() || "smtp.gmail.com";
  const parsedPort = Number.parseInt(process.env.SMTP_PORT || "587", 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
  const secureEnv = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure = secureEnv ? secureEnv === "true" : port === 465;
  const from = process.env.SMTP_FROM?.trim() || `BDC UTDI <${user}>`;

  return { host, port, secure, user, pass, from };
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatWibSchedule(startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const datePart = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(start);

  const timeFmt = new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${datePart}, ${timeFmt.format(start)} - ${timeFmt.format(end)} WIB`;
}

function buildReminderEmailContent(
  session: MeetSession,
  recipientName: string,
  portalUrl: string
): { subject: string; text: string; html: string } {
  const scheduleLabel = formatWibSchedule(session.scheduled_at, session.expires_at);
  const safeMeetUrl = session.meet_url ? normalizeHttpUrl(session.meet_url) : null;
  const subject = `[Pengingat BDC] ${session.title} (${session.course_title})`;

  const textLines = [
    `Halo ${recipientName},`,
    "",
    "Mengingatkan bahwa ada sesi pertemuan Business Dev Club (BDC) UTDI yang akan segera dimulai:",
    "",
    `Judul     : ${session.title}`,
    `Topik/Sesi: ${session.course_title}`,
    `Pemateri  : ${session.instructor}`,
    `Jadwal    : ${scheduleLabel}`,
    safeMeetUrl ? `Tautan    : ${safeMeetUrl}` : "Lokasi    : Pertemuan Tatap Muka / Offline (cek portal BDC)",
    "",
    `Buka portal BDC untuk detail & presensi: ${portalUrl}/attendance`,
    "",
    "Sampai jumpa di sesi!",
    "Tim Business Dev Club (BDC) UTDI",
  ];

  const meetBlockHtml = safeMeetUrl
    ? `<p style="margin: 16px 0;"><a href="${escapeHtml(safeMeetUrl)}" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;">Gabung Pertemuan</a></p>`
    : `<p style="margin: 12px 0; color: #334155;"><strong>Lokasi:</strong> Pertemuan Tatap Muka / Offline (cek detail di portal BDC)</p>`;

  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#0f172a;background:#ffffff;border:1px solid #e2e8f0;border-radius:12px;">
      <p style="font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#2563eb;margin:0 0 8px;">Pengingat Pertemuan BDC UTDI</p>
      <h2 style="margin:0 0 12px;font-size:20px;line-height:1.3;">${escapeHtml(session.title)}</h2>
      <p style="margin:0 0 16px;color:#334155;">Halo <strong>${escapeHtml(recipientName)}</strong>, sesi pertemuan BDC akan segera dimulai:</p>
      <table style="width:100%;border-collapse:collapse;background:#f8fafc;border-radius:8px;margin-bottom:16px;">
        <tr><td style="padding:8px 12px;color:#64748b;width:110px;">Topik</td><td style="padding:8px 12px;font-weight:600;">${escapeHtml(session.course_title)}</td></tr>
        <tr><td style="padding:8px 12px;color:#64748b;">Pemateri</td><td style="padding:8px 12px;">${escapeHtml(session.instructor)}</td></tr>
        <tr><td style="padding:8px 12px;color:#64748b;">Jadwal</td><td style="padding:8px 12px;font-weight:600;">${escapeHtml(scheduleLabel)}</td></tr>
      </table>
      ${meetBlockHtml}
      <p style="margin:16px 0 0;font-size:13px;color:#475569;">
        Presensi &amp; jadwal lengkap tersedia di <a href="${escapeHtml(portalUrl)}/attendance" style="color:#2563eb;">Portal BDC</a>.
      </p>
    </div>
  `.trim();

  return { subject, text: textLines.join("\n"), html };
}

/**
 * Mengirim email pengingat pertemuan secara batch via SMTP Nodemailer.
 * Menggunakan pool koneksi dan menutup transport setelah selesai agar aman di serverless.
 */
export async function sendSessionReminderBatch(
  session: MeetSession,
  recipients: EmailRecipient[]
): Promise<BatchSendResult> {
  const config = getSmtpConfig();
  if (!config) {
    return { configured: false, sent: 0, failed: 0 };
  }

  if (recipients.length === 0) {
    return { configured: true, sent: 0, failed: 0 };
  }

  const portalUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://bdcutdi.vercel.app").replace(/\/+$/, "");

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    pool: true,
    maxConnections: 3,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  let sent = 0;
  let failed = 0;
  const CHUNK_SIZE = 10;

  try {
    for (let i = 0; i < recipients.length; i += CHUNK_SIZE) {
      const chunk = recipients.slice(i, i + CHUNK_SIZE);
      const results = await Promise.allSettled(
        chunk.map((recipient) => {
          const content = buildReminderEmailContent(session, recipient.full_name || "Peserta", portalUrl);
          return transporter.sendMail({
            from: config.from,
            to: recipient.email,
            subject: content.subject,
            text: content.text,
            html: content.html,
          });
        })
      );

      for (const result of results) {
        if (result.status === "fulfilled") {
          sent += 1;
        } else {
          failed += 1;
        }
      }
    }
  } finally {
    transporter.close();
  }

  return { configured: true, sent, failed };
}
