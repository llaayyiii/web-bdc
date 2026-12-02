import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendSessionReminderBatch, type EmailRecipient } from "@/lib/email/mailer";
import type { MeetSession } from "@/lib/types/database";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret) return false;

  const authHeader = request.headers.get("authorization") || "";
  const prefix = "Bearer ";
  if (!authHeader.startsWith(prefix)) return false;

  const provided = authHeader.slice(prefix.length).trim();
  const expectedBuf = Buffer.from(expectedSecret, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (expectedBuf.length !== providedBuf.length) return false;

  return timingSafeEqual(expectedBuf, providedBuf);
}

function getReminderWindowMinutes(): number {
  const rawMinutes = Number.parseFloat(process.env.REMINDER_WINDOW_MINUTES || "");
  if (Number.isFinite(rawMinutes) && rawMinutes > 0) return rawMinutes;

  const rawHours = Number.parseFloat(process.env.REMINDER_WINDOW_HOURS || "24");
  return Number.isFinite(rawHours) && rawHours > 0 ? rawHours * 60 : 24 * 60;
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function buildSampleTestSession(now: Date): MeetSession {
  const start = new Date(now.getTime() + 60 * 60 * 1000);
  const end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
  return {
    id: "test-reminder-preview",
    course_id: "BDC-PREVIEW",
    course_title: "Business Dev Club UTDI",
    title: "Uji Coba Pengingat Pertemuan BDC",
    instructor: "Tim Kurator BDC",
    meet_url: "https://meet.google.com/",
    qr_token: "PREVIEW",
    scheduled_at: start.toISOString(),
    expires_at: end.toISOString(),
    status: "scheduled",
  };
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const testEmail = request.nextUrl.searchParams.get("testEmail")?.trim().toLowerCase();
  if (testEmail) {
    if (!isValidEmail(testEmail)) {
      return NextResponse.json({ error: "Format testEmail tidak valid." }, { status: 400 });
    }

    const supabaseForTest = createAdminClient();
    let targetSession: MeetSession | null = null;
    if (supabaseForTest) {
      const { data } = await supabaseForTest
        .from("meet_sessions")
        .select("*")
        .eq("status", "scheduled")
        .gte("scheduled_at", now.toISOString())
        .order("scheduled_at", { ascending: true })
        .limit(1);
      if (data && data.length > 0) {
        targetSession = data[0] as MeetSession;
      }
    }

    const usedSampleSession = !targetSession;
    const sessionToSend = targetSession ?? buildSampleTestSession(now);
    const result = await sendSessionReminderBatch(sessionToSend, [
      { email: testEmail, full_name: "Peserta Uji Coba" },
    ]);

    if (!result.configured) {
      return NextResponse.json(
        { error: "SMTP belum dikonfigurasi (SMTP_USER / SMTP_PASS kosong)." },
        { status: 503 }
      );
    }

    return NextResponse.json({
      ok: result.sent > 0 && result.failed === 0,
      mode: "test",
      recipient: testEmail,
      usedSampleSession,
      emailsSent: result.sent,
      emailsFailed: result.failed,
    });
  }

  const supabase = createAdminClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database admin client unconfigured" }, { status: 503 });
  }

  const windowMinutes = getReminderWindowMinutes();
  const windowEnd = new Date(now.getTime() + windowMinutes * 60 * 1000);

  const { data: sessions, error: sessionsError } = await supabase
    .from("meet_sessions")
    .select("*")
    .eq("status", "scheduled")
    .is("reminder_sent_at", null)
    .gte("scheduled_at", now.toISOString())
    .lte("scheduled_at", windowEnd.toISOString())
    .order("scheduled_at", { ascending: true });

  if (sessionsError) {
    console.error("[cron:session-reminders] Gagal membaca meet_sessions:", sessionsError.message);
    return NextResponse.json({ error: "Failed to query sessions" }, { status: 500 });
  }

  const pendingSessions = (sessions || []) as MeetSession[];
  if (pendingSessions.length === 0) {
    return NextResponse.json({
      ok: true,
      windowMinutes,
      sessionsFound: 0,
      sessionsNotified: 0,
      emailsSent: 0,
      emailsFailed: 0,
    });
  }

  const { data: learners, error: learnersError } = await supabase
    .from("profiles")
    .select("email, full_name")
    .eq("role", "learner");

  if (learnersError) {
    console.error("[cron:session-reminders] Gagal membaca profiles:", learnersError.message);
    return NextResponse.json({ error: "Failed to query learners" }, { status: 500 });
  }

  const recipients: EmailRecipient[] = (learners || [])
    .filter((row): row is EmailRecipient => typeof row.email === "string" && row.email.includes("@"))
    .map((row) => ({ email: row.email.trim(), full_name: row.full_name || "Peserta" }));

  if (recipients.length === 0) {
    return NextResponse.json({
      ok: true,
      windowMinutes,
      sessionsFound: pendingSessions.length,
      sessionsNotified: 0,
      emailsSent: 0,
      emailsFailed: 0,
      note: "No learner recipients found",
    });
  }

  let sessionsNotified = 0;
  let emailsSent = 0;
  let emailsFailed = 0;

  for (const session of pendingSessions) {
    const result = await sendSessionReminderBatch(session, recipients);
    if (!result.configured) {
      return NextResponse.json(
        { error: "SMTP belum dikonfigurasi (SMTP_USER / SMTP_PASS kosong)." },
        { status: 503 }
      );
    }

    emailsSent += result.sent;
    emailsFailed += result.failed;

    if (result.sent > 0) {
      const { error: updateError } = await supabase
        .from("meet_sessions")
        .update({ reminder_sent_at: new Date().toISOString() })
        .eq("id", session.id);

      if (updateError) {
        console.error(`[cron:session-reminders] Gagal update reminder_sent_at untuk ${session.id}:`, updateError.message);
      } else {
        sessionsNotified += 1;
      }
    }
  }

  console.info(
    "[cron:session-reminders]",
    JSON.stringify({
      windowMinutes,
      sessionsFound: pendingSessions.length,
      sessionsNotified,
      emailsSent,
      emailsFailed,
    })
  );

  return NextResponse.json({
    ok: true,
    windowMinutes,
    sessionsFound: pendingSessions.length,
    sessionsNotified,
    emailsSent,
    emailsFailed,
  });
}
