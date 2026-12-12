import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { validateEnquiry } from "@/lib/enquiry";
import { countRecentEnquiriesByIp, insertPublicEnquiry } from "@/lib/queries/enquiries";
import type { EnquiryPayload } from "@/types";

const NO_STORE_HEADERS = { "Cache-Control": "no-store, max-age=0" };
const MAX_ENQUIRIES_PER_WINDOW = 5;
const WINDOW_MINUTES = 15;

// Fast in-memory burst protection complementing the durable DB IP check
const recentMemoryHits = new Map<string, number[]>();

function getClientIp(request: NextRequest): string | null {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  return realIp ? realIp.slice(0, 64) : null;
}

function isBurstLimited(ip: string): boolean {
  const now = Date.now();
  const cutoff = now - 60_000;
  const timestamps = (recentMemoryHits.get(ip) ?? []).filter((t) => t > cutoff);
  if (timestamps.length >= 3) {
    recentMemoryHits.set(ip, timestamps);
    return true;
  }
  timestamps.push(now);
  recentMemoryHits.set(ip, timestamps);
  if (recentMemoryHits.size > 500) {
    recentMemoryHits.clear();
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const raw = (await request.json().catch(() => null)) as EnquiryPayload | null;
    if (!raw || typeof raw !== "object") {
      return NextResponse.json(
        { ok: false, mode: "live", message: "Invalid request payload." },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    // Honeypot check: silently accept without inserting spam into database
    if (typeof raw.website === "string" && raw.website.trim().length > 0) {
      return NextResponse.json(
        {
          ok: true,
          mode: "live",
          message: "Thank you! Your enquiry has been received.",
        },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    const errors = validateEnquiry(raw);
    const firstError = Object.values(errors).find(Boolean);
    if (firstError) {
      return NextResponse.json(
        { ok: false, mode: "live", message: firstError, errors },
        { status: 400, headers: NO_STORE_HEADERS },
      );
    }

    const ipAddress = getClientIp(request);
    if (ipAddress) {
      if (isBurstLimited(ipAddress)) {
        return NextResponse.json(
          {
            ok: false,
            mode: "live",
            message: "Too many enquiry attempts in a short time. Please wait a minute and try again.",
          },
          { status: 429, headers: NO_STORE_HEADERS },
        );
      }

      const recentDbCount = await countRecentEnquiriesByIp(ipAddress, WINDOW_MINUTES);
      if (recentDbCount >= MAX_ENQUIRIES_PER_WINDOW) {
        return NextResponse.json(
          {
            ok: false,
            mode: "live",
            message:
              "You have submitted multiple enquiries recently. Please call our hotline directly or try again shortly.",
          },
          { status: 429, headers: NO_STORE_HEADERS },
        );
      }
    }

    const userAgent = request.headers.get("user-agent")?.slice(0, 500) ?? null;

    const enquiryId = await insertPublicEnquiry({
      fullName: raw.name.trim().slice(0, 150),
      email: raw.email.trim().toLowerCase().slice(0, 191),
      phone: raw.phone.trim().slice(0, 40),
      destinationName: raw.destination?.trim().slice(0, 120) || null,
      studyLevel: raw.studyLevel?.trim().slice(0, 100) || null,
      message: raw.message?.trim().slice(0, 2000) || null,
      sourcePage: raw.source?.trim().slice(0, 120) || "website",
      ipAddress,
      userAgent,
    });

    revalidatePath("/admin");
    revalidatePath("/admin/enquiries");

    return NextResponse.json(
      {
        ok: true,
        mode: "live",
        enquiryId,
        message:
          "Thank you! Your study abroad enquiry has been saved and our counselling team will reach out to you shortly.",
      },
      { status: 201, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    console.error(
      "[api/enquiries] Failed to store student enquiry:",
      err instanceof Error ? err.message : String(err),
    );
    return NextResponse.json(
      {
        ok: false,
        mode: "live",
        message:
          "Our enquiry service is temporarily unavailable. Please call or WhatsApp our counselling desk directly.",
      },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }
}
