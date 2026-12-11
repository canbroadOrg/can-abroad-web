import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { query } from "@/lib/db";
import { CACHE_TAGS } from "@/lib/cache-tags";
import type { QueryResult, Stat } from "@/types";

interface StatRow extends RowDataPacket {
  id: number;
  stat_key: string;
  value: number;
  prefix?: string;
  suffix: string;
  label: string;
  description: string | null;
  icon_name: string;
  display_order: number;
  is_active: number;
}

function mapStat(row: StatRow): Stat {
  return {
    id: row.stat_key,
    dbId: Number(row.id),
    value: Number(row.value),
    prefix: row.prefix ?? "",
    suffix: row.suffix ?? "",
    label: row.label,
    description: row.description,
    iconName: row.icon_name,
    displayOrder: Number(row.display_order),
    isActive: Boolean(row.is_active),
  };
}

function isMissingPrefixColumnError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return msg.includes("Unknown column") && msg.includes("prefix");
}

async function queryStatRows(onlyActive: boolean): Promise<StatRow[]> {
  const whereClause = onlyActive ? "WHERE is_active = 1" : "";
  try {
    return await query<StatRow[]>(
      `SELECT id, stat_key, value, prefix, suffix, label, description, icon_name, display_order, is_active
       FROM stats
       ${whereClause}
       ORDER BY display_order ASC, id ASC`,
    );
  } catch (err) {
    if (!isMissingPrefixColumnError(err)) throw err;
    return query<StatRow[]>(
      `SELECT id, stat_key, value, suffix, label, description, icon_name, display_order, is_active
       FROM stats
       ${whereClause}
       ORDER BY display_order ASC, id ASC`,
    );
  }
}

async function fetchActiveStatsCached(): Promise<Stat[]> {
  "use cache";
  cacheLife("max");
  cacheTag(CACHE_TAGS.stats);

  const rows = await queryStatRows(true);
  return rows.map(mapStat);
}

export async function getActiveStats(): Promise<QueryResult<Stat[]>> {
  try {
    const data = await fetchActiveStatsCached();
    return { data, dbAvailable: true };
  } catch (err) {
    console.error(
      "[queries/statistics] Failed to fetch stats:",
      err instanceof Error ? err.message : String(err),
    );
    return { data: [], dbAvailable: false };
  }
}

export function indexStats(stats: Stat[]): Record<string, Stat> {
  const out: Record<string, Stat> = {};
  for (const s of stats) {
    out[s.id] = s;
  }
  return out;
}

export async function getAllStatsForAdmin(): Promise<Stat[]> {
  const rows = await queryStatRows(false);
  return rows.map(mapStat);
}
