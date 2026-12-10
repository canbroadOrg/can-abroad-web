import fs from "node:fs/promises";
import path from "node:path";
import nextEnv from "@next/env";
import {
  checkMysqlConnection,
  createMysqlPool,
  getSafeDatabaseTarget,
} from "../src/lib/db-pool.mjs";
import {
  blogPostsSeed,
  destinationsSeed,
  intakesSeed,
  officeLocationsSeed,
  pageMetadataSeed,
  pageSectionsSeed,
  servicesSeed,
  siteSettingsSeed,
  statsSeed,
  studyAreasSeed,
  studyLevelsSeed,
  testimonialsSeed,
} from "../database/seeds/initial-data.mjs";

const { loadEnvConfig } = nextEnv;
const CLOUDINARY_MANIFEST_PATH = path.resolve(
  process.cwd(),
  "database",
  "seeds",
  "cloudinary-manifest.json",
);

async function loadCloudinaryManifest() {
  try {
    const raw = await fs.readFile(CLOUDINARY_MANIFEST_PATH, "utf8");
    const parsed = JSON.parse(raw);
    return parsed?.assets && typeof parsed.assets === "object" ? parsed.assets : {};
  } catch {
    return {};
  }
}

function resolveSeedMedia(manifestAssets, localUrl) {
  if (!localUrl) return { url: localUrl, publicId: null };
  const entry = manifestAssets[localUrl];
  if (entry?.secureUrl && entry?.publicId) {
    return { url: entry.secureUrl, publicId: entry.publicId };
  }
  return { url: localUrl, publicId: null };
}

function createTracker(tableName, expectedCount) {
  return {
    tableName,
    expectedCount,
    inserted: 0,
    skipped: 0,
    failed: 0,
    finalCount: 0,
  };
}

async function countTableRows(conn, tableName) {
  const [rows] = await conn.query(`SELECT COUNT(*) AS cnt FROM \`${tableName}\``);
  return Array.isArray(rows) && rows[0] ? Number(rows[0].cnt) : 0;
}

async function main() {
  loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");

  const target = getSafeDatabaseTarget(process.env);
  const pool = createMysqlPool(process.env);

  try {
    const health = await checkMysqlConnection(pool);
    if (!health.ok) {
      throw new Error("Database connection check failed.");
    }
    if (health.databaseName !== target.database) {
      throw new Error(
        `Database mismatch: expected "${target.database}", connected to "${health.databaseName}".`,
      );
    }

    console.log("Database Seed Preflight Verified:");
    console.log(`  Host:     ${target.host}:${target.port}`);
    console.log(`  Database: ${health.databaseName}`);
    console.log(`  Engine:   ${health.serverVersion}`);
    console.log(`  Tables:   ${health.tableCount}`);

    if (health.tableCount < 21) {
      throw new Error(
        `Expected 21 tables from schema migrations, found ${health.tableCount}. Run "npm run db:migrate" first.`,
      );
    }

    const conn = await pool.getConnection();
    const manifestAssets = await loadCloudinaryManifest();
    const manifestList = Object.values(manifestAssets);
    const reports = [];

    try {
      // 0. media_assets (natural key: cloudinary_public_id)
      if (manifestList.length > 0) {
        const mediaRep = createTracker("media_assets", manifestList.length);
        for (const asset of manifestList) {
          try {
            const [existing] = await conn.execute(
              "SELECT id FROM media_assets WHERE cloudinary_public_id = ? LIMIT 1",
              [asset.publicId],
            );
            if (existing.length > 0) {
              mediaRep.skipped += 1;
              continue;
            }
            await conn.execute(
              `INSERT INTO media_assets
                (cloudinary_public_id, secure_url, original_filename, resource_type, format, width, height, bytes, folder, category)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                asset.publicId,
                asset.secureUrl,
                asset.originalFilename,
                asset.resourceType || "image",
                asset.format,
                asset.width ?? null,
                asset.height ?? null,
                asset.bytes ?? 0,
                asset.folder,
                asset.category,
              ],
            );
            mediaRep.inserted += 1;
          } catch (err) {
            mediaRep.failed += 1;
            console.error(`  [ERROR] media_assets(${asset.publicId}): ${err.message}`);
          }
        }
        mediaRep.finalCount = await countTableRows(conn, "media_assets");
        reports.push(mediaRep);
      }
      // 1. site_settings (natural key: setting_key)
      const settingsRep = createTracker("site_settings", siteSettingsSeed.length);
      for (const item of siteSettingsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM site_settings WHERE setting_key = ? LIMIT 1",
            [item.setting_key],
          );
          if (existing.length > 0) {
            settingsRep.skipped += 1;
            continue;
          }
          await conn.execute(
            `INSERT INTO site_settings
              (setting_key, setting_group, label, setting_value, value_type, description, is_public, display_order)
             VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
            [
              item.setting_key,
              item.setting_group,
              item.label,
              item.setting_value,
              item.value_type,
              item.description,
              item.display_order,
            ],
          );
          settingsRep.inserted += 1;
        } catch (err) {
          settingsRep.failed += 1;
          console.error(`  [ERROR] site_settings(${item.setting_key}): ${err.message}`);
        }
      }
      settingsRep.finalCount = await countTableRows(conn, "site_settings");
      reports.push(settingsRep);

      // 2. office_locations (natural key: slug)
      const officeRep = createTracker("office_locations", officeLocationsSeed.length);
      for (const item of officeLocationsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM office_locations WHERE slug = ? LIMIT 1",
            [item.slug],
          );
          if (existing.length > 0) {
            officeRep.skipped += 1;
            continue;
          }
          const officeMedia = resolveSeedMedia(manifestAssets, item.image_url);
          await conn.execute(
            `INSERT INTO office_locations
              (slug, name, office_title, badge_label, area_label, address_line_1, address_line_2, address_line_3,
               locality, region, postal_code, country_code, phone_primary, phone_secondary, email,
               image_url, image_alt, image_public_id, maps_search_url, maps_embed_url, is_primary, is_active, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              item.slug,
              item.name,
              item.office_title,
              item.badge_label,
              item.area_label,
              item.address_line_1,
              item.address_line_2,
              item.address_line_3,
              item.locality,
              item.region,
              item.postal_code,
              item.country_code,
              item.phone_primary,
              item.phone_secondary,
              item.email,
              officeMedia.url,
              item.image_alt,
              officeMedia.publicId,
              item.maps_search_url,
              item.maps_embed_url,
              item.is_primary,
              item.is_active,
              item.display_order,
            ],
          );
          officeRep.inserted += 1;
        } catch (err) {
          officeRep.failed += 1;
          console.error(`  [ERROR] office_locations(${item.slug}): ${err.message}`);
        }
      }
      officeRep.finalCount = await countTableRows(conn, "office_locations");
      reports.push(officeRep);

      // 3. stats (natural key: stat_key)
      const statsRep = createTracker("stats", statsSeed.length);
      for (const item of statsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM stats WHERE stat_key = ? LIMIT 1",
            [item.stat_key],
          );
          if (existing.length > 0) {
            statsRep.skipped += 1;
            continue;
          }
          await conn.execute(
            `INSERT INTO stats
              (stat_key, value, suffix, label, description, icon_name, display_order, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              item.stat_key,
              item.value,
              item.suffix,
              item.label,
              item.description,
              item.icon_name,
              item.display_order,
              item.is_active,
            ],
          );
          statsRep.inserted += 1;
        } catch (err) {
          statsRep.failed += 1;
          console.error(`  [ERROR] stats(${item.stat_key}): ${err.message}`);
        }
      }
      statsRep.finalCount = await countTableRows(conn, "stats");
      reports.push(statsRep);

      // 4. destinations (natural key: slug) + destination_sections (natural key: destination_id + display_order)
      const destRep = createTracker("destinations", destinationsSeed.length);
      const totalExpectedSections = destinationsSeed.reduce((acc, d) => acc + d.sections.length, 0);
      const destSecRep = createTracker("destination_sections", totalExpectedSections);
      const destIdBySlug = new Map();

      for (const dest of destinationsSeed) {
        let destId;
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM destinations WHERE slug = ? LIMIT 1",
            [dest.slug],
          );
          if (existing.length > 0) {
            destId = Number(existing[0].id);
            destRep.skipped += 1;
          } else {
            const destMedia = resolveSeedMedia(manifestAssets, dest.image_url);
            const [res] = await conn.execute(
              `INSERT INTO destinations
                (slug, name, cta_label, summary, image_url, image_alt, image_public_id, capital, language, currency,
                 article_title, seo_title, seo_description, display_order, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                dest.slug,
                dest.name,
                dest.cta_label,
                dest.summary,
                destMedia.url,
                dest.image_alt,
                destMedia.publicId,
                dest.capital,
                dest.language,
                dest.currency,
                dest.article_title,
                dest.seo_title,
                dest.seo_description,
                dest.display_order,
                dest.is_active,
              ],
            );
            destId = Number(res.insertId);
            destRep.inserted += 1;
          }
          destIdBySlug.set(dest.slug, destId);

          for (let idx = 0; idx < dest.sections.length; idx += 1) {
            const sec = dest.sections[idx];
            const orderNum = idx + 1;
            try {
              const [existingSec] = await conn.execute(
                "SELECT id FROM destination_sections WHERE destination_id = ? AND display_order = ? LIMIT 1",
                [destId, orderNum],
              );
              if (existingSec.length > 0) {
                destSecRep.skipped += 1;
                continue;
              }
              await conn.execute(
                `INSERT INTO destination_sections (destination_id, heading, body, display_order)
                 VALUES (?, ?, ?, ?)`,
                [destId, sec.heading, sec.body, orderNum],
              );
              destSecRep.inserted += 1;
            } catch (err) {
              destSecRep.failed += 1;
              console.error(
                `  [ERROR] destination_sections(${dest.slug}#${orderNum}): ${err.message}`,
              );
            }
          }
        } catch (err) {
          destRep.failed += 1;
          console.error(`  [ERROR] destinations(${dest.slug}): ${err.message}`);
        }
      }
      destRep.finalCount = await countTableRows(conn, "destinations");
      destSecRep.finalCount = await countTableRows(conn, "destination_sections");
      reports.push(destRep, destSecRep);

      // 5. services (natural key: slug) + service_highlights (natural key: service_id + display_order)
      const svcRep = createTracker("services", servicesSeed.length);
      const totalExpectedHighlights = servicesSeed.reduce((acc, s) => acc + s.highlights.length, 0);
      const svcHlRep = createTracker("service_highlights", totalExpectedHighlights);

      for (const svc of servicesSeed) {
        let svcId;
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM services WHERE slug = ? LIMIT 1",
            [svc.slug],
          );
          if (existing.length > 0) {
            svcId = Number(existing[0].id);
            svcRep.skipped += 1;
          } else {
            const svcMedia = resolveSeedMedia(manifestAssets, svc.image_url);
            const [res] = await conn.execute(
              `INSERT INTO services
                (slug, title, short_title, description, image_url, image_alt, image_public_id, seo_title, seo_description, display_order, is_active)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                svc.slug,
                svc.title,
                svc.short_title,
                svc.description,
                svcMedia.url,
                svc.image_alt,
                svcMedia.publicId,
                svc.seo_title,
                svc.seo_description,
                svc.display_order,
                svc.is_active,
              ],
            );
            svcId = Number(res.insertId);
            svcRep.inserted += 1;
          }

          for (let idx = 0; idx < svc.highlights.length; idx += 1) {
            const text = svc.highlights[idx];
            const orderNum = idx + 1;
            try {
              const [existingHl] = await conn.execute(
                "SELECT id FROM service_highlights WHERE service_id = ? AND display_order = ? LIMIT 1",
                [svcId, orderNum],
              );
              if (existingHl.length > 0) {
                svcHlRep.skipped += 1;
                continue;
              }
              await conn.execute(
                `INSERT INTO service_highlights (service_id, highlight_text, display_order)
                 VALUES (?, ?, ?)`,
                [svcId, text, orderNum],
              );
              svcHlRep.inserted += 1;
            } catch (err) {
              svcHlRep.failed += 1;
              console.error(`  [ERROR] service_highlights(${svc.slug}#${orderNum}): ${err.message}`);
            }
          }
        } catch (err) {
          svcRep.failed += 1;
          console.error(`  [ERROR] services(${svc.slug}): ${err.message}`);
        }
      }
      svcRep.finalCount = await countTableRows(conn, "services");
      svcHlRep.finalCount = await countTableRows(conn, "service_highlights");
      reports.push(svcRep, svcHlRep);

      // 6. intakes (natural key: destination_id)
      const intakeRep = createTracker("intakes", intakesSeed.length);
      const defaultIntakeDisclaimer =
        siteSettingsSeed.find((s) => s.setting_key === "intake_disclaimer")?.setting_value ?? "";

      for (const intake of intakesSeed) {
        try {
          const destId = destIdBySlug.get(intake.destination_slug);
          if (!destId) {
            throw new Error(`Missing destination ID for slug "${intake.destination_slug}".`);
          }
          const [existing] = await conn.execute(
            "SELECT id FROM intakes WHERE destination_id = ? LIMIT 1",
            [destId],
          );
          if (existing.length > 0) {
            intakeRep.skipped += 1;
            continue;
          }
          await conn.execute(
            `INSERT INTO intakes
              (destination_id, seasons, notes, disclaimer, is_featured, is_active, display_order)
             VALUES (?, ?, NULL, ?, ?, 1, ?)`,
            [
              destId,
              intake.seasons,
              defaultIntakeDisclaimer,
              intake.is_featured,
              intake.display_order,
            ],
          );
          intakeRep.inserted += 1;
        } catch (err) {
          intakeRep.failed += 1;
          console.error(`  [ERROR] intakes(${intake.destination_slug}): ${err.message}`);
        }
      }
      intakeRep.finalCount = await countTableRows(conn, "intakes");
      reports.push(intakeRep);

      // 7. testimonials (natural key: slug)
      const testRep = createTracker("testimonials", testimonialsSeed.length);
      for (const item of testimonialsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM testimonials WHERE slug = ? LIMIT 1",
            [item.slug],
          );
          if (existing.length > 0) {
            testRep.skipped += 1;
            continue;
          }
          const testMedia = resolveSeedMedia(manifestAssets, item.photo_url);
          await conn.execute(
            `INSERT INTO testimonials
              (slug, student_name, quote, destination_label, university_label, photo_url, photo_alt, photo_public_id, photo_position, is_active, display_order)
             VALUES (?, ?, ?, NULL, NULL, ?, ?, ?, ?, 1, ?)`,
            [
              item.slug,
              item.student_name,
              item.quote,
              testMedia.url,
              item.photo_alt,
              testMedia.publicId,
              item.photo_position,
              item.display_order,
            ],
          );
          testRep.inserted += 1;
        } catch (err) {
          testRep.failed += 1;
          console.error(`  [ERROR] testimonials(${item.slug}): ${err.message}`);
        }
      }
      testRep.finalCount = await countTableRows(conn, "testimonials");
      reports.push(testRep);

      // 8. blog_posts (natural key: slug)
      const blogRep = createTracker("blog_posts", blogPostsSeed.length);
      for (const post of blogPostsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM blog_posts WHERE slug = ? LIMIT 1",
            [post.slug],
          );
          if (existing.length > 0) {
            blogRep.skipped += 1;
            continue;
          }
          const blogMedia = resolveSeedMedia(manifestAssets, post.featured_image_url);
          await conn.execute(
            `INSERT INTO blog_posts
              (slug, title, category, excerpt, content, featured_image_url, featured_image_alt, featured_image_public_id,
               status, is_featured, published_at, seo_title, seo_description, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              post.slug,
              post.title,
              post.category,
              post.excerpt,
              post.content,
              blogMedia.url,
              post.featured_image_alt,
              blogMedia.publicId,
              post.status,
              post.is_featured,
              post.published_at,
              post.seo_title,
              post.seo_description,
              post.display_order,
            ],
          );
          blogRep.inserted += 1;
        } catch (err) {
          blogRep.failed += 1;
          console.error(`  [ERROR] blog_posts(${post.slug}): ${err.message}`);
        }
      }
      blogRep.finalCount = await countTableRows(conn, "blog_posts");
      reports.push(blogRep);

      // 9. study_levels (natural key: slug)
      const levelRep = createTracker("study_levels", studyLevelsSeed.length);
      for (const lvl of studyLevelsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM study_levels WHERE slug = ? LIMIT 1",
            [lvl.slug],
          );
          if (existing.length > 0) {
            levelRep.skipped += 1;
            continue;
          }
          await conn.execute(
            `INSERT INTO study_levels (slug, name, short_code, description, display_order, is_active)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [lvl.slug, lvl.name, lvl.short_code, lvl.description, lvl.display_order, lvl.is_active],
          );
          levelRep.inserted += 1;
        } catch (err) {
          levelRep.failed += 1;
          console.error(`  [ERROR] study_levels(${lvl.slug}): ${err.message}`);
        }
      }
      levelRep.finalCount = await countTableRows(conn, "study_levels");
      reports.push(levelRep);

      // 10. study_areas (natural key: slug)
      const areaRep = createTracker("study_areas", studyAreasSeed.length);
      for (const area of studyAreasSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM study_areas WHERE slug = ? LIMIT 1",
            [area.slug],
          );
          if (existing.length > 0) {
            areaRep.skipped += 1;
            continue;
          }
          await conn.execute(
            `INSERT INTO study_areas (slug, label, description, icon_name, display_order, is_active)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [
              area.slug,
              area.label,
              area.description,
              area.icon_name,
              area.display_order,
              area.is_active,
            ],
          );
          areaRep.inserted += 1;
        } catch (err) {
          areaRep.failed += 1;
          console.error(`  [ERROR] study_areas(${area.slug}): ${err.message}`);
        }
      }
      areaRep.finalCount = await countTableRows(conn, "study_areas");
      reports.push(areaRep);

      // 11. page_metadata (natural key: route_path)
      const metaRep = createTracker("page_metadata", pageMetadataSeed.length);
      for (const meta of pageMetadataSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM page_metadata WHERE route_path = ? LIMIT 1",
            [meta.route_path],
          );
          if (existing.length > 0) {
            metaRep.skipped += 1;
            continue;
          }
          const metaMedia = resolveSeedMedia(manifestAssets, meta.og_image_url);
          await conn.execute(
            `INSERT INTO page_metadata
              (route_path, page_key, page_label, seo_title, seo_description, og_image_url, og_image_alt, og_image_public_id, no_index)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              meta.route_path,
              meta.page_key,
              meta.page_label,
              meta.seo_title,
              meta.seo_description,
              metaMedia.url,
              meta.og_image_alt,
              metaMedia.publicId,
              meta.no_index,
            ],
          );
          metaRep.inserted += 1;
        } catch (err) {
          metaRep.failed += 1;
          console.error(`  [ERROR] page_metadata(${meta.route_path}): ${err.message}`);
        }
      }
      metaRep.finalCount = await countTableRows(conn, "page_metadata");
      reports.push(metaRep);

      // 12. page_sections (natural key: page_key + section_key)
      const secRep = createTracker("page_sections", pageSectionsSeed.length);
      for (const sec of pageSectionsSeed) {
        try {
          const [existing] = await conn.execute(
            "SELECT id FROM page_sections WHERE page_key = ? AND section_key = ? LIMIT 1",
            [sec.page_key, sec.section_key],
          );
          if (existing.length > 0) {
            secRep.skipped += 1;
            continue;
          }
          const rawSectionImg =
            sec.page_key === "home" &&
            sec.section_key === "hero" &&
            sec.image_url === "/images/hero/hero-student.jpg"
              ? "/images/hero/hero-student-cutout.png"
              : sec.image_url;
          const secMedia = resolveSeedMedia(manifestAssets, rawSectionImg);
          await conn.execute(
            `INSERT INTO page_sections
              (page_key, section_key, section_label, eyebrow, heading_before, heading_highlight, heading_after,
               heading_full, subtitle, body, body_secondary, cta_primary_label, cta_primary_href,
               cta_secondary_label, cta_secondary_href, image_url, image_alt, image_public_id, extra_json, is_active, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              sec.page_key,
              sec.section_key,
              sec.section_label,
              sec.eyebrow,
              sec.heading_before,
              sec.heading_highlight,
              sec.heading_after,
              sec.heading_full,
              sec.subtitle,
              sec.body,
              sec.body_secondary,
              sec.cta_primary_label,
              sec.cta_primary_href,
              sec.cta_secondary_label,
              sec.cta_secondary_href,
              secMedia.url,
              sec.image_alt,
              secMedia.publicId,
              sec.extra_json,
              sec.is_active,
              sec.display_order,
            ],
          );
          secRep.inserted += 1;
        } catch (err) {
          secRep.failed += 1;
          console.error(`  [ERROR] page_sections(${sec.page_key}.${sec.section_key}): ${err.message}`);
        }
      }
      secRep.finalCount = await countTableRows(conn, "page_sections");
      reports.push(secRep);

      // Empty datasets intentionally remain at 0 (no fabricated records)
      for (const emptyTable of ["partner_universities", "courses", "events", "enquiries", "admin_users"]) {
        const rep = createTracker(emptyTable, 0);
        rep.finalCount = await countTableRows(conn, emptyTable);
        reports.push(rep);
      }

      console.log("\n===========================================================================");
      console.log("CANBROAD SEEDING REPORT");
      console.log("===========================================================================");
      console.log(
        "Table Name              | Expected | Inserted | Skipped | Failed | Final Count",
      );
      console.log(
        "------------------------|----------|----------|---------|--------|------------",
      );
      let totalFailed = 0;
      for (const r of reports) {
        totalFailed += r.failed;
        console.log(
          `${r.tableName.padEnd(23)} | ${String(r.expectedCount).padStart(8)} | ${String(r.inserted).padStart(8)} | ${String(r.skipped).padStart(7)} | ${String(r.failed).padStart(6)} | ${String(r.finalCount).padStart(11)}`,
        );
      }
      console.log("===========================================================================");

      // Verify destination section counts per country
      const [perDest] = await conn.query(
        `SELECT d.slug, d.name, COUNT(ds.id) AS section_count
         FROM destinations d
         LEFT JOIN destination_sections ds ON ds.destination_id = d.id
         GROUP BY d.id, d.slug, d.name
         ORDER BY d.display_order ASC`,
      );
      console.log("\nDestination Guide Section Counts:");
      for (const row of perDest) {
        console.log(`  ${String(row.name).padEnd(18)} (${row.slug}): ${row.section_count} sections`);
      }

      if (totalFailed > 0) {
        throw new Error(`Seeding completed with ${totalFailed} failed record(s).`);
      }
    } finally {
      conn.release();
    }
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\nDatabase Seeding FAILED: ${message}`);
  process.exitCode = 1;
});
