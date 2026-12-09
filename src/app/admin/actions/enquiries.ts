"use server";

import { revalidatePath } from "next/cache";
import { requireAdminAction } from "@/lib/auth";
import { execute } from "@/lib/db";
import { parsePositiveInt } from "@/lib/admin-validation";
import type { EnquiryStatus } from "@/types";
import type { ActionResult } from "./destinations";

const VALID_STATUSES = new Set<EnquiryStatus>([
  "new",
  "contacted",
  "in_progress",
  "closed",
  "spam",
]);

export async function updateEnquiryAction(input: {
  id: number;
  status: EnquiryStatus;
  adminNotes?: string | null;
}): Promise<ActionResult> {
  try {
    const admin = await requireAdminAction();
    const enquiryId = parsePositiveInt(input.id);
    if (!enquiryId) return { ok: false, message: "Invalid enquiry ID." };

    if (!VALID_STATUSES.has(input.status)) {
      return { ok: false, message: "Invalid enquiry status." };
    }

    const adminNotes = (input.adminNotes ?? "").trim() || null;

    await execute(
      `UPDATE enquiries
       SET status = ?, admin_notes = ?, assigned_admin_id = ?
       WHERE id = ?`,
      [input.status, adminNotes, admin.adminId, enquiryId],
    );

    revalidatePath("/admin");
    revalidatePath("/admin/enquiries");
    return { ok: true, message: "Enquiry updated." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to update enquiry." };
  }
}

export async function deleteEnquiryAction(id: number): Promise<ActionResult> {
  try {
    await requireAdminAction();
    const enquiryId = parsePositiveInt(id);
    if (!enquiryId) return { ok: false, message: "Invalid enquiry ID." };

    await execute("DELETE FROM enquiries WHERE id = ?", [enquiryId]);
    revalidatePath("/admin");
    revalidatePath("/admin/enquiries");
    return { ok: true, message: "Enquiry deleted." };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Failed to delete enquiry." };
  }
}
