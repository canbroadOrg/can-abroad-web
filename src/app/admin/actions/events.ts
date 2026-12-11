"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query } from "@/lib/db";
import { cleanupReplacedMediaAsset } from "@/lib/media-cleanup";
import { resolvePublicIdForImageUrl } from "@/lib/queries/media";
import { CACHE_TAGS, invalidatePublicCaches } from "@/lib/cache-tags";
import {
  isValidSlug,
  parseNonNegativeInt,
  parsePositiveInt,
  slugify,
  validateImageUrl,
  validateOptionalHttpUrl,
} from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveEventAction(input: {
  id?: number;
  title: string;
  slug: string;
  eventType: string;
  eventDate: string;
  endDate?: string | null;
  dateLabel?: string | null;
  location: string;
  mode: string;
  destinationId?: number | null;
  description: string;
  imageUrl?: string | null;
  imageAlt?: string | null;
  imagePublicId?: string | null;
  registrationUrl?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}): Promise<ActionResult<{ id: number }>> {
  try {
    await requireAdminAction();

    const title = input.title.trim();
    const slug = slugify(input.slug || title);
    const eventType = input.eventType.trim() || "Counselling Fair";
    const location = input.location.trim();
    const mode = input.mode.trim() || "In-Person";
    const destinationId = input.destinationId ? parsePositiveInt(input.destinationId) : null;
    const description = input.description.trim();
    const imageUrl = (input.imageUrl ?? "").trim() || null;
    const imageAlt = (input.imageAlt ?? "").trim() || null;
    const registrationUrl = (input.registrationUrl ?? "").trim() || null;
    const dateLabel = (input.dateLabel ?? "").trim() || null;
    const isFeatured = input.isFeatured ? 1 : 0;
    const isActive = input.isActive ? 1 : 0;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);

    if (!title) return { ok: false, message: "Event title is required." };
    if (!isValidSlug(slug)) return { ok: false, message: "Please provide a valid URL slug." };
    if (!location) return { ok: false, message: "Event location is required." };
    if (!description) return { ok: false, message: "Event description is required." };

    const eventDateObj = new Date(input.eventDate);
    if (!input.eventDate || Number.isNaN(eventDateObj.getTime())) {
      return { ok: false, message: "Please provide a valid event date and time." };
    }

    let endDateObj: Date | null = null;
    if (input.endDate && input.endDate.trim()) {
      endDateObj = new Date(input.endDate.trim());
      if (Number.isNaN(endDateObj.getTime())) {
        return { ok: false, message: "Invalid end date." };
      }
    }

    if (imageUrl) {
      const imgErr = validateImageUrl(imageUrl, false);
      if (imgErr) return { ok: false, message: imgErr };
    }

    const imagePublicId = await resolvePublicIdForImageUrl(imageUrl, input.imagePublicId);

    if (registrationUrl) {
      const regErr = validateOptionalHttpUrl(registrationUrl, "Registration URL");
      if (regErr) return { ok: false, message: regErr };
    }

    interface Row extends RowDataPacket {
      id: number;
    }
    if (destinationId) {
      const destExists = await query<Row[]>(
        "SELECT id FROM destinations WHERE id = ? LIMIT 1",
        [destinationId],
      );
      if (destExists.length === 0) return { ok: false, message: "Selected destination does not exist." };
    }

    const dup = await query<Row[]>("SELECT id FROM events WHERE slug = ? LIMIT 1", [slug]);

    if (input.id) {
      if (dup.length > 0 && Number(dup[0].id) !== input.id) {
        return { ok: false, message: `Slug "${slug}" is already used by another event.` };
      }

      interface PrevMediaRow extends RowDataPacket {
        image_url: string | null;
        image_public_id: string | null;
      }
      const prevRows = await query<PrevMediaRow[]>(
        "SELECT image_url, image_public_id FROM events WHERE id = ? LIMIT 1",
        [input.id],
      );
      if (prevRows.length === 0) {
        return { ok: false, message: "Event record not found." };
      }

      await execute(
        `UPDATE events
         SET slug = ?, title = ?, event_type = ?, event_date = ?, end_date = ?, date_label = ?,
             location = ?, mode = ?, destination_id = ?, description = ?,
             image_url = ?, image_alt = ?, image_public_id = ?, registration_url = ?,
             is_featured = ?, is_active = ?, display_order = ?
         WHERE id = ?`,
        [
          slug,
          title,
          eventType,
          eventDateObj,
          endDateObj,
          dateLabel,
          location,
          mode,
          destinationId,
          description,
          imageUrl,
          imageAlt,
          imagePublicId,
          registrationUrl,
          isFeatured,
          isActive,
          displayOrder,
          input.id,
        ],
      );

      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].image_url,
        oldPublicId: prevRows[0].image_public_id,
        newUrl: imageUrl,
        newPublicId: imagePublicId,
        contextLabel: `events#${input.id}`,
      });
      invalidatePublicCaches([CACHE_TAGS.events], ["/", "/events"]);
      revalidatePath("/admin/events");
      return { ok: true, message: `Event "${title}" updated.`, data: { id: input.id } };
    }

    if (dup.length > 0) return { ok: false, message: `Event slug "${slug}" already exists.` };

    const res = await execute(
      `INSERT INTO events
        (slug, title, event_type, event_date, end_date, date_label, location, mode, destination_id,
         description, image_url, image_alt, image_public_id, registration_url, is_featured, is_active, display_order)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        title,
        eventType,
        eventDateObj,
        endDateObj,
        dateLabel,
        location,
        mode,
        destinationId,
        description,
        imageUrl,
        imageAlt,
        imagePublicId,
        registrationUrl,
        isFeatured,
        isActive,
        displayOrder,
      ],
    );

    invalidatePublicCaches([CACHE_TAGS.events], ["/", "/events"]);
    revalidatePath("/admin/events");
    return {
      ok: true,
      message: `Event "${title}" created.`,
      data: { id: Number(res.insertId) },
    };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to save event." };
  }
}

export async function toggleEventFieldAction(
  id: number,
  field: "is_active" | "is_featured",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const evId = parsePositiveInt(id);
    if (!evId) return { ok: false, message: "Invalid event ID." };

    interface Row extends RowDataPacket {
      is_active: number;
      is_featured: number;
    }
    const rows = await query<Row[]>(
      "SELECT is_active, is_featured FROM events WHERE id = ? LIMIT 1",
      [evId],
    );
    if (rows.length === 0) return { ok: false, message: "Event not found." };

    const col = field === "is_featured" ? "is_featured" : "is_active";
    const nextVal = rows[0][col] ? 0 : 1;
    await execute(`UPDATE events SET ${col} = ? WHERE id = ?`, [nextVal, evId]);

    invalidatePublicCaches([CACHE_TAGS.events], ["/", "/events"]);
    revalidatePath("/admin/events");
    return { ok: true, message: "Event updated." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to update event." };
  }
}

export async function deleteEventAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const evId = parsePositiveInt(id);
    if (!evId) return { ok: false, message: "Invalid event ID." };

    interface PrevMediaRow extends RowDataPacket {
      image_url: string | null;
      image_public_id: string | null;
    }
    const prevRows = await query<PrevMediaRow[]>(
      "SELECT image_url, image_public_id FROM events WHERE id = ? LIMIT 1",
      [evId],
    );

    await execute("DELETE FROM events WHERE id = ?", [evId]);

    if (prevRows.length > 0) {
      await cleanupReplacedMediaAsset({
        oldUrl: prevRows[0].image_url,
        oldPublicId: prevRows[0].image_public_id,
        contextLabel: `events#${evId} (deleted)`,
      });
    }
    invalidatePublicCaches([CACHE_TAGS.events], ["/", "/events"]);
    revalidatePath("/admin/events");
    return { ok: true, message: "Event deleted." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to delete event." };
  }
}
