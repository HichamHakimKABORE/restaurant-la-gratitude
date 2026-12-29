import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { put } from '@vercel/blob';
import {
  ensureNeonSchema,
  getMemoryGallery,
  isMemoryFallbackAllowed,
  DB_UNAVAILABLE_ERROR,
  invalidateGalleryCache,
  recordAdminAuditLog,
  GalleryImage
} from '@/lib/db';
import { isAdminRequest } from '@/lib/auth-server';
import { sanitizeText, validateImageSource } from '@/lib/validation';
import { isAllowedOrigin } from '@/lib/csrf';
import { getClientIp } from '@/lib/rate-limit';
import { readJsonObjectBody } from '@/lib/request-body';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const revalidate = 0;

const GALLERY_CACHE_TTL_MS = 10000;
const BLOB_MIGRATION_MAX_BYTES = 5 * 1024 * 1024;
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

let galleryBlobMigrationDone = false;
let galleryBlobMigrationPromise: Promise<void> | null = null;

/**
 * Migration automatique et idempotente des anciennes photos Base64 de la galerie vers Vercel Blob.
 * Ne supprime jamais une photo en cas d'erreur et s'arrête dès qu'il n'y a plus aucune ligne data:image/.
 */
async function migrateBase64GalleryToBlob(sql: NonNullable<Awaited<ReturnType<typeof ensureNeonSchema>>>): Promise<void> {
  if (galleryBlobMigrationDone) return;
  if (!process.env.BLOB_READ_WRITE_TOKEN || !process.env.BLOB_READ_WRITE_TOKEN.trim()) {
    return;
  }
  if (galleryBlobMigrationPromise) {
    return galleryBlobMigrationPromise;
  }

  galleryBlobMigrationPromise = (async () => {
    try {
      const legacyRows = (await sql`
        SELECT id, image_url
        FROM restaurant_gallery
        WHERE image_url LIKE 'data:image/%'
        ORDER BY id ASC
      `) as Array<{ id: number; image_url: string }>;

      if (legacyRows.length === 0) {
        galleryBlobMigrationDone = true;
        return;
      }

      let allSucceeded = true;
      let migratedCount = 0;

      for (const row of legacyRows) {
        const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(
          row.image_url || ''
        );
        if (!match) {
          allSucceeded = false;
          continue;
        }
        const normalizedMime = match[1].toLowerCase() === 'image/jpg' ? 'image/jpeg' : match[1].toLowerCase();
        const ext = MIME_TO_EXT[normalizedMime];
        if (!ext) {
          allSucceeded = false;
          continue;
        }
        const buffer = Buffer.from(match[2].replace(/\s+/g, ''), 'base64');
        if (buffer.length <= 0 || buffer.length > BLOB_MIGRATION_MAX_BYTES) {
          allSucceeded = false;
          continue;
        }

        try {
          const pathname = `gallery/migrated-${row.id}-${Date.now()}-${randomBytes(3).toString('hex')}.${ext}`;
          const blob = await put(pathname, buffer, {
            access: 'public',
            contentType: normalizedMime
          });
          await sql`
            UPDATE restaurant_gallery
            SET image_url = ${blob.url}
            WHERE id = ${row.id} AND image_url LIKE 'data:image/%'
          `;
          migratedCount += 1;
        } catch (uploadErr) {
          console.error(`Migration Blob échouée pour la photo galerie ID ${row.id}:`, uploadErr);
          allSucceeded = false;
        }
      }

      if (migratedCount > 0) {
        invalidateGalleryCache();
      }
      if (allSucceeded) {
        galleryBlobMigrationDone = true;
      }
    } catch (err) {
      console.error('Migration Blob galerie error:', err);
    } finally {
      galleryBlobMigrationPromise = null;
    }
  })();

  return galleryBlobMigrationPromise;
}

export async function GET() {
  try {
    if (
      galleryBlobMigrationDone &&
      global._galleryCache &&
      Date.now() - global._galleryCache.ts < GALLERY_CACHE_TTL_MS
    ) {
      return NextResponse.json(
        {
          source: 'cache',
          images: global._galleryCache.data
        },
        { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
      );
    }

    const sql = await ensureNeonSchema();
    if (sql) {
      await migrateBase64GalleryToBlob(sql);
      const rows = (await sql`
        SELECT id, title, image_url, display_order, created_at
        FROM restaurant_gallery
        ORDER BY display_order ASC, id DESC
      `) as GalleryImage[];
      global._galleryCache = { data: rows, ts: Date.now() };
      return NextResponse.json(
        { source: 'neon', images: rows },
        { headers: { 'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60' } }
      );
    }
    return NextResponse.json({ source: 'memory', images: getMemoryGallery() });
  } catch (error) {
    console.error('GET /api/gallery error:', error);
    return NextResponse.json({
      source: 'fallback',
      images: global._galleryCache?.data || getMemoryGallery()
    });
  }
}

export async function POST(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: 'Origine non autorisée (CSRF).' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (!(await isAdminRequest(request))) {
    return NextResponse.json(
      { error: 'Non autorisé.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  const parsed = await readJsonObjectBody(request, 1024 * 1024, 'Requête trop volumineuse (max 1 Mo).');
  if (!parsed.ok) return parsed.response;
  try {
    const body = parsed.data;
    const { title, image_url, display_order } = body;

    const checkImg = validateImageSource(image_url);
    if (!checkImg.ok) {
      return NextResponse.json(
        { error: checkImg.error || 'Image non autorisée.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const cleanTitle = sanitizeText(title, 180) || 'Photo Restaurant La Gratitude';
    const orderNum = display_order !== undefined ? Number(display_order) : 50;
    if (!Number.isInteger(orderNum) || orderNum < 0 || orderNum > 99999) {
      return NextResponse.json(
        { error: 'Ordre d’affichage invalide.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const sql = await ensureNeonSchema();
    if (!sql && !isMemoryFallbackAllowed()) {
      return NextResponse.json(
        { error: DB_UNAVAILABLE_ERROR },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    invalidateGalleryCache();

    if (sql) {
      await sql`
        INSERT INTO restaurant_gallery (title, image_url, display_order)
        VALUES (
          ${cleanTitle},
          ${checkImg.value},
          ${orderNum}
        )
      `;
      const rows = (await sql`
        SELECT id, title, image_url, display_order, created_at
        FROM restaurant_gallery
        ORDER BY display_order ASC, id DESC
      `) as GalleryImage[];
      global._galleryCache = { data: rows, ts: Date.now() };
      await recordAdminAuditLog('gallery_added', null, `Photo ajoutée: ${cleanTitle}`, getClientIp(request));
      return NextResponse.json(
        { ok: true, source: 'neon', images: rows },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    } else {
      const mem = getMemoryGallery();
      const newImg: GalleryImage = {
        id: mem.length > 0 ? Math.max(...mem.map(i => i.id)) + 1 : 1,
        title: cleanTitle,
        image_url: checkImg.value,
        display_order: orderNum,
        created_at: new Date().toISOString()
      };
      mem.unshift(newImg);
      return NextResponse.json(
        { ok: true, source: 'memory', images: mem },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
  } catch (error) {
    console.error('POST /api/gallery error:', error);
    return NextResponse.json(
      { error: 'Failed to add image' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function PATCH(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: 'Origine non autorisée (CSRF).' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (!(await isAdminRequest(request))) {
    return NextResponse.json(
      { error: 'Non autorisé.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  const parsed = await readJsonObjectBody(request, 1024 * 1024, 'Requête trop volumineuse (max 1 Mo).');
  if (!parsed.ok) return parsed.response;
  try {
    const body = parsed.data;
    const { id, title, display_order, swap_with_id, order_ids } = body;

    let cleanOrderIds: number[] | null = null;
    if (order_ids !== undefined) {
      if (!Array.isArray(order_ids) || order_ids.length === 0 || order_ids.length > 200) {
        return NextResponse.json({ error: 'Liste d’ordre invalide.' }, { status: 400 });
      }
      const seen = new Set<number>();
      const parsedIds: number[] = [];
      for (const rawId of order_ids) {
        const numId = Number(rawId);
        if (!Number.isInteger(numId) || numId <= 0 || seen.has(numId)) {
          return NextResponse.json({ error: 'Identifiant de photo invalide dans la liste.' }, { status: 400 });
        }
        seen.add(numId);
        parsedIds.push(numId);
      }
      cleanOrderIds = parsedIds;
    }

    const imgId = cleanOrderIds ? 0 : Number(id);
    if (!cleanOrderIds && (!Number.isInteger(imgId) || imgId <= 0)) {
      return NextResponse.json({ error: 'Identifiant de photo invalide.' }, { status: 400 });
    }

    const swapWithId = !cleanOrderIds && swap_with_id !== undefined ? Number(swap_with_id) : null;
    if (swapWithId !== null && (!Number.isInteger(swapWithId) || swapWithId <= 0 || swapWithId === imgId)) {
      return NextResponse.json({ error: 'Identifiant d’échange invalide.' }, { status: 400 });
    }

    const cleanTitle =
      title !== undefined
        ? sanitizeText(title, 180) || 'Photo Restaurant La Gratitude'
        : null;

    let cleanOrder: number | null = null;
    if (display_order !== undefined) {
      const ord = Number(display_order);
      if (!Number.isInteger(ord) || ord < 0 || ord > 99999) {
        return NextResponse.json({ error: 'Ordre d’affichage invalide.' }, { status: 400 });
      }
      cleanOrder = ord;
    }

    const sql = await ensureNeonSchema();
    if (!sql && !isMemoryFallbackAllowed()) {
      return NextResponse.json(
        { error: DB_UNAVAILABLE_ERROR },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    invalidateGalleryCache();

    if (sql) {
      if (cleanOrderIds !== null) {
        const updates = cleanOrderIds.map((photoId, idx) => ({ id: photoId, ord: idx + 1 }));
        await Promise.all([
          sql`
            UPDATE restaurant_gallery AS g
            SET display_order = v.ord
            FROM jsonb_to_recordset(${JSON.stringify(updates)}::jsonb) AS v(id int, ord int)
            WHERE g.id = v.id AND g.display_order IS DISTINCT FROM v.ord
          `,
          recordAdminAuditLog(
            'gallery_updated',
            cleanOrderIds[0],
            `Réorganisation rapide de ${cleanOrderIds.length} photos`,
            getClientIp(request)
          )
        ]);
      } else if (swapWithId !== null) {
        const currentRows = (await sql`
          SELECT id, display_order
          FROM restaurant_gallery
          ORDER BY display_order ASC, id DESC
        `) as Array<{ id: number; display_order: number }>;
        const idxA = currentRows.findIndex(r => r.id === imgId);
        const idxB = currentRows.findIndex(r => r.id === swapWithId);
        if (idxA !== -1 && idxB !== -1) {
          const temp = currentRows[idxA];
          currentRows[idxA] = currentRows[idxB];
          currentRows[idxB] = temp;
          const updates = currentRows
            .map((row, idx) => ({ id: row.id, ord: idx + 1, prev: row.display_order }))
            .filter(item => item.prev !== item.ord)
            .map(({ id: rowId, ord }) => ({ id: rowId, ord }));
          if (updates.length > 0) {
            await Promise.all([
              sql`
                UPDATE restaurant_gallery AS g
                SET display_order = v.ord
                FROM jsonb_to_recordset(${JSON.stringify(updates)}::jsonb) AS v(id int, ord int)
                WHERE g.id = v.id
              `,
              recordAdminAuditLog(
                'gallery_updated',
                imgId,
                `Mise à jour ordre photo ID ${imgId}`,
                getClientIp(request)
              )
            ]);
          }
        }
      } else if (cleanOrder === 1) {
        await Promise.all([
          sql`
            UPDATE restaurant_gallery
            SET
              title = CASE WHEN id = ${imgId} THEN COALESCE(${cleanTitle}, title) ELSE title END,
              display_order = CASE WHEN id = ${imgId} THEN 1 ELSE display_order + 1 END
          `,
          recordAdminAuditLog(
            'gallery_updated',
            imgId,
            cleanTitle ? `Mise à jour photo: ${cleanTitle}` : `Photo ID ${imgId} placée en 1re position`,
            getClientIp(request)
          )
        ]);
      } else {
        await Promise.all([
          sql`
            UPDATE restaurant_gallery
            SET title = COALESCE(${cleanTitle}, title),
                display_order = COALESCE(${cleanOrder}, display_order)
            WHERE id = ${imgId}
          `,
          recordAdminAuditLog(
            'gallery_updated',
            imgId,
            cleanTitle ? `Mise à jour photo: ${cleanTitle}` : `Mise à jour ordre photo ID ${imgId}`,
            getClientIp(request)
          )
        ]);
      }
      return NextResponse.json(
        { ok: true, source: 'neon' },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    } else {
      const mem = getMemoryGallery();
      if (cleanOrderIds !== null) {
        const orderMap = new Map(cleanOrderIds.map((photoId, idx) => [photoId, idx + 1]));
        mem.forEach(item => {
          const nextOrd = orderMap.get(item.id);
          if (nextOrd !== undefined) item.display_order = nextOrd;
        });
        mem.sort((a, b) => a.display_order - b.display_order || b.id - a.id);
      } else if (swapWithId !== null) {
        const idxA = mem.findIndex(i => i.id === imgId);
        const idxB = mem.findIndex(i => i.id === swapWithId);
        if (idxA !== -1 && idxB !== -1) {
          const temp = mem[idxA];
          mem[idxA] = mem[idxB];
          mem[idxB] = temp;
          mem.forEach((item, idx) => {
            item.display_order = idx + 1;
          });
        }
      } else {
        const img = mem.find(i => i.id === imgId);
        if (img) {
          if (cleanTitle !== null) img.title = cleanTitle;
          if (cleanOrder !== null) img.display_order = cleanOrder;
        }
      }
      return NextResponse.json(
        { ok: true, source: 'memory' },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
  } catch (error) {
    console.error('PATCH /api/gallery error:', error);
    return NextResponse.json(
      { error: 'Failed to update image' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}

export async function DELETE(request: Request) {
  if (!isAllowedOrigin(request)) {
    return NextResponse.json(
      { error: 'Origine non autorisée (CSRF).' },
      { status: 403, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  if (!(await isAdminRequest(request))) {
    return NextResponse.json(
      { error: 'Non autorisé.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  try {
    const { searchParams } = new URL(request.url);
    const id = Number(searchParams.get('id'));
    if (!Number.isInteger(id) || id <= 0) {
      return NextResponse.json(
        { error: 'Identifiant de photo invalide.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const sql = await ensureNeonSchema();
    if (!sql && !isMemoryFallbackAllowed()) {
      return NextResponse.json(
        { error: DB_UNAVAILABLE_ERROR },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }
    invalidateGalleryCache();

    if (sql) {
      await sql`DELETE FROM restaurant_gallery WHERE id = ${id}`;
      await recordAdminAuditLog('gallery_deleted', id, `Suppression photo ID ${id}`, getClientIp(request));
      const rows = (await sql`
        SELECT id, title, image_url, display_order, created_at
        FROM restaurant_gallery
        ORDER BY display_order ASC, id DESC
      `) as GalleryImage[];
      global._galleryCache = { data: rows, ts: Date.now() };
      return NextResponse.json(
        { ok: true, source: 'neon', images: rows },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    } else {
      const mem = getMemoryGallery();
      const idx = mem.findIndex(i => i.id === id);
      if (idx !== -1) mem.splice(idx, 1);
      return NextResponse.json(
        { ok: true, source: 'memory', images: mem },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
  } catch (error) {
    console.error('DELETE /api/gallery error:', error);
    return NextResponse.json(
      { error: 'Failed to delete image' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
