"use server";

import type { RowDataPacket } from "mysql2/promise";
import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute, query, withTransaction } from "@/lib/db";
import { CACHE_TAGS, destinationTag, invalidatePublicCaches } from "@/lib/cache-tags";
import { parseNonNegativeInt, parsePositiveInt } from "@/lib/admin-validation";
import type { ActionResult } from "./destinations";

export async function saveIntakeAction(input: {
  id?: number;
  destinationId: number;
  seasons: string;
  notes?: string | null;
  disclaimer?: string | null;
  isFeatured: boolean;
  isActive: boolean;
  displayOrder: number;
}): Promise<ActionResult> {
  try {
    await requireAdminAction();

    const destinationId = parsePositiveInt(input.destinationId);
    if (!destinationId) return { ok: false, message: "Please select a valid destination." };
    const seasons = input.seasons.trim();
    if (!seasons) return { ok: false, message: "Intake seasons text is required." };

    const notes = (input.notes ?? "").trim() || null;
    const disclaimer = (input.disclaimer ?? "").trim() || null;
    const isFeatured = input.isFeatured ? 1 : 0;
    const isActive = input.isActive ? 1 : 0;
    const displayOrder = parseNonNegativeInt(input.displayOrder, 1);

    interface DestRow extends RowDataPacket {
      slug: string;
    }
    const destRows = await query<DestRow[]>(
      "SELECT slug FROM destinations WHERE id = ? LIMIT 1",
      [destinationId],
    );
    if (destRows.length === 0) return { ok: false, message: "Selected destination does not exist." };

    if (input.id) {
      await execute(
        `UPDATE intakes
         SET seasons = ?, notes = ?, disclaimer = ?, is_featured = ?, is_active = ?, display_order = ?
         WHERE id = ?`,
        [seasons, notes, disclaimer, isFeatured, isActive, displayOrder, input.id],
      );
    } else {
      interface ExistRow extends RowDataPacket {
        id: number;
      }
      const existing = await query<ExistRow[]>(
        "SELECT id FROM intakes WHERE destination_id = ? LIMIT 1",
        [destinationId],
      );
      if (existing.length > 0) {
        return {
          ok: false,
          message: "An intake record already exists for this destination.",
        };
      }
      await execute(
        `INSERT INTO intakes (destination_id, seasons, notes, disclaimer, is_featured, is_active, display_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [destinationId, seasons, notes, disclaimer, isFeatured, isActive, displayOrder],
      );
    }

    invalidatePublicCaches(
      [CACHE_TAGS.intakes, CACHE_TAGS.destinations, destinationTag(destRows[0].slug)],
      ["/", "/intakes", "/courses", `/destinations/${destRows[0].slug}`],
    );
    revalidatePath("/admin/intakes");
    return { ok: true, message: "Intake saved." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to save intake." };
  }
}

export async function toggleIntakeFieldAction(
  id: number,
  field: "is_featured" | "is_active",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const intakeId = parsePositiveInt(id);
    if (!intakeId) return { ok: false, message: "Invalid intake ID." };

    interface Row extends RowDataPacket {
      destination_slug: string;
      is_featured: number;
      is_active: number;
    }
    const rows = await query<Row[]>(
      `SELECT d.slug AS destination_slug, i.is_featured, i.is_active
       FROM intakes i
       INNER JOIN destinations d ON d.id = i.destination_id
       WHERE i.id = ? LIMIT 1`,
      [intakeId],
    );
    if (rows.length === 0) return { ok: false, message: "Intake record not found." };

    const col = field === "is_featured" ? "is_featured" : "is_active";
    const nextVal = rows[0][col] ? 0 : 1;
    await execute(`UPDATE intakes SET ${col} = ? WHERE id = ?`, [nextVal, intakeId]);

    invalidatePublicCaches(
      [CACHE_TAGS.intakes, destinationTag(rows[0].destination_slug)],
      ["/", "/intakes", "/courses", `/destinations/${rows[0].destination_slug}`],
    );
    revalidatePath("/admin/intakes");
    return { ok: true, message: "Intake updated." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to update intake." };
  }
}

export async function moveIntakeOrderAction(
  id: number,
  direction: "up" | "down",
): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const intakeId = parsePositiveInt(id);
    if (!intakeId) return { ok: false, message: "Invalid intake ID." };

    interface Row extends RowDataPacket {
      id: number;
    }
    const all = await query<Row[]>("SELECT id FROM intakes ORDER BY display_order ASC, id ASC");
    const idx = all.findIndex((r) => Number(r.id) === intakeId);
    if (idx === -1) return { ok: false, message: "Intake not found." };
    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= all.length) return { ok: true, message: "Order unchanged." };

    const list = [...all];
    const [moved] = list.splice(idx, 1);
    list.splice(swapIdx, 0, moved);

    await withTransaction(async (conn) => {
      for (let i = 0; i < list.length; i += 1) {
        await conn.execute("UPDATE intakes SET display_order = ? WHERE id = ?", [i + 1, list[i].id]);
      }
    });

    invalidatePublicCaches([CACHE_TAGS.intakes], ["/", "/intakes", "/courses"]);
    revalidatePath("/admin/intakes");
    return { ok: true, message: "Intake display order updated." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to reorder intakes." };
  }
}
