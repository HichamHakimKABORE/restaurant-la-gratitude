import { NextResponse } from 'next/server';
import { randomBytes } from 'node:crypto';
import { put } from '@vercel/blob';
import { isAdminRequest } from '@/lib/auth-server';
import { isAllowedOrigin } from '@/lib/csrf';
import { getClientIp } from '@/lib/rate-limit';
import { recordAdminAuditLog } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 Mo maximum après compression côté client

const ALLOWED_MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp'
};

function sanitizeSlug(raw: string): string {
  return (
    (raw || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60) || 'plat'
  );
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
      { error: 'Session expirée. Veuillez vous reconnecter.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN || !process.env.BLOB_READ_WRITE_TOKEN.trim()) {
    return NextResponse.json(
      {
        error:
          'Stockage Vercel Blob non configuré (BLOB_READ_WRITE_TOKEN manquant). Activez Blob dans Vercel > Storage.'
      },
      { status: 503, headers: { 'Cache-Control': 'no-store' } }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get('file');
    const folderRaw = String(formData.get('folder') || 'dishes');
    const slugRaw = String(formData.get('slug') || '');

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Aucun fichier image fourni.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const ext = ALLOWED_MIME_TO_EXT[file.type];
    if (!ext) {
      return NextResponse.json(
        { error: 'Format d’image non autorisé. Utilisez JPG, PNG ou WEBP.' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { error: 'Image trop lourde (maximum 2 Mo après compression).' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const folder = folderRaw === 'gallery' ? 'gallery' : 'dishes';
    const stamp = Date.now();
    const rand = randomBytes(3).toString('hex');
    const pathname =
      folder === 'dishes'
        ? `dishes/${sanitizeSlug(slugRaw)}-${stamp}-${rand}.${ext}`
        : `gallery/${stamp}-${rand}.${ext}`;

    const blob = await put(pathname, file, {
      access: 'public',
      contentType: file.type
    });

    await recordAdminAuditLog(
      'image_uploaded',
      pathname,
      `Image envoyée vers Vercel Blob (${Math.round(file.size / 1024)} Ko)`,
      getClientIp(request)
    ).catch(() => {});

    return NextResponse.json(
      { ok: true, url: blob.url, pathname: blob.pathname },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('POST /api/upload error:', error);
    return NextResponse.json(
      { error: 'Impossible d’envoyer l’image vers le stockage.' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
