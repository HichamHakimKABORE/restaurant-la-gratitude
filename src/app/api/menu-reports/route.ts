import { NextResponse } from 'next/server';
import {
  ensureNeonSchema,
  getMemoryMenuHistory,
  isMemoryFallbackAllowed,
  DB_UNAVAILABLE_ERROR,
  invalidateMenuHistoryCache,
  getLogicalMenuDate,
  sortDailyMenuDishes,
  recordAdminAuditLog,
  type DailyMenuRecord,
  type Dish
} from '@/lib/db';
import { isAdminRequest } from '@/lib/auth-server';
import { isAllowedOrigin } from '@/lib/csrf';
import { getClientIp } from '@/lib/rate-limit';
import { sanitizeNotes, sanitizeText } from '@/lib/validation';
import { readJsonObjectBody } from '@/lib/request-body';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
export const revalidate = 0;

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
function isValidDateStr(val: unknown): val is string {
  if (typeof val !== 'string' || !DATE_REGEX.test(val)) return false;
  const d = new Date(val);
  return !isNaN(d.getTime());
}

export async function GET(request: Request) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json(
      { error: 'Non autorisé.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  try {
    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    if ((startDate && !isValidDateStr(startDate)) || (endDate && !isValidDateStr(endDate))) {
      return NextResponse.json(
        { error: 'Format de date invalide (attendu: AAAA-MM-JJ).' },
        { status: 400, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    const sql = await ensureNeonSchema();
    const todayStr = getLogicalMenuDate();

    if (sql) {
      // Si des plats du Menu du Jour sont cochés aujourd'hui mais pas encore archivés dans daily_menu_history,
      // on synchronise automatiquement le rapport d'aujourd'hui pour qu'il apparaisse immédiatement.
      const existingToday = await sql`
        SELECT id FROM daily_menu_history WHERE menu_date = ${todayStr}::date LIMIT 1
      `;
      if (existingToday.length === 0) {
        const activeRows = (await sql`
          SELECT id, name, category, daily_section, price, stock_status, is_available_today
          FROM dishes
          WHERE availability_mode = 'daily' AND is_available_today = true
          ORDER BY display_order ASC, id ASC
        `) as Dish[];
        if (activeRows.length > 0) {
          const sortedActive = sortDailyMenuDishes(activeRows);
          await sql`
            INSERT INTO daily_menu_history (menu_date, dishes_json, total_dishes, notes, updated_at)
            VALUES (
              ${todayStr},
              ${JSON.stringify(sortedActive)}::jsonb,
              ${sortedActive.length},
              ${`Menu du Jour actif (${sortedActive.length} plats)`},
              NOW()
            )
            ON CONFLICT (menu_date) DO NOTHING
          `;
        }
      }

      let rows: any[] = [];
      if (startDate && endDate) {
        rows = await sql`
          SELECT id, TO_CHAR(menu_date, 'YYYY-MM-DD') AS menu_date, dishes_json, total_dishes, notes, created_at
          FROM daily_menu_history
          WHERE menu_date >= ${startDate}::date AND menu_date <= ${endDate}::date
          ORDER BY menu_date DESC
          LIMIT 366
        `;
      } else {
        rows = await sql`
          SELECT id, TO_CHAR(menu_date, 'YYYY-MM-DD') AS menu_date, dishes_json, total_dishes, notes, created_at
          FROM daily_menu_history
          ORDER BY menu_date DESC
          LIMIT 180
        `;
      }

      const reports: DailyMenuRecord[] = rows.map(r => ({
        id: r.id,
        menu_date: r.menu_date,
        dishes_json: Array.isArray(r.dishes_json) ? r.dishes_json : JSON.parse(r.dishes_json || '[]'),
        total_dishes: r.total_dishes || 0,
        notes: r.notes || '',
        created_at: r.created_at
      }));

      return NextResponse.json({ reports }, { headers: { 'Cache-Control': 'no-store' } });
    }

    // Memory fallback
    let history = getMemoryMenuHistory();

    if (startDate && endDate) {
      history = history.filter(h => h.menu_date >= startDate && h.menu_date <= endDate);
    }

    const reports: DailyMenuRecord[] = history.map(h => ({ ...h }));

    return NextResponse.json({ reports }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('API menu-reports GET error:', error);
    return NextResponse.json(
      { reports: getMemoryMenuHistory() },
      { headers: { 'Cache-Control': 'no-store' } }
    );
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
      { error: 'Session expirée. Veuillez vous reconnecter.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  const parsed = await readJsonObjectBody(request, 1024 * 1024, 'Requête trop volumineuse (max 1 Mo).');
  if (!parsed.ok) return parsed.response;
  try {
    const body = parsed.data;
    const todayStr = getLogicalMenuDate();
    const menuDate = body.menu_date || todayStr;
    if (!isValidDateStr(menuDate)) {
      return NextResponse.json({ error: 'Date invalide.' }, { status: 400 });
    }
    const rawDishes = Array.isArray(body.dishes) ? body.dishes.slice(0, 200) : [];
    const dishesList = rawDishes.map((item: any) => ({
      id: Number(item?.id) || 0,
      name: sanitizeText(item?.name, 160) || 'Plat',
      category: sanitizeText(item?.category, 60) || 'Plats',
      daily_section: ['riz', 'soupes', 'traditionnels', 'grillades', 'boissons', 'autres'].includes(item?.daily_section)
        ? item.daily_section
        : null,
      price: Math.max(0, Math.round(Number(item?.price) || 0)),
      stock_status: ['available', 'low', 'soldout'].includes(item?.stock_status)
        ? item.stock_status
        : 'available',
      is_available_today: Boolean(item?.is_available_today)
    }));
    const notes = sanitizeNotes(body.notes, 400) || 'Enregistré depuis l’espace Admin';
    const totalDishes = dishesList.length;

    const sql = await ensureNeonSchema();
    if (!sql && !isMemoryFallbackAllowed()) {
      return NextResponse.json(
        { error: DB_UNAVAILABLE_ERROR },
        { status: 503, headers: { 'Cache-Control': 'no-store' } }
      );
    }

    if (sql) {
      await sql`
        INSERT INTO daily_menu_history (menu_date, dishes_json, total_dishes, notes, updated_at)
        VALUES (${menuDate}, ${JSON.stringify(dishesList)}::jsonb, ${totalDishes}, ${notes}, NOW())
        ON CONFLICT (menu_date) DO UPDATE
        SET dishes_json = EXCLUDED.dishes_json,
            total_dishes = EXCLUDED.total_dishes,
            notes = EXCLUDED.notes,
            updated_at = NOW()
      `;

      invalidateMenuHistoryCache();
      await recordAdminAuditLog('menu_report_saved', menuDate, `Rapport enregistré (${totalDishes} plats)`, getClientIp(request));
      return NextResponse.json(
        { success: true, message: 'Rapport du jour enregistré avec succès' },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }

    // Memory fallback
    const history = getMemoryMenuHistory();
    const existingIdx = history.findIndex(h => h.menu_date === menuDate);
    if (existingIdx >= 0) {
      history[existingIdx] = {
        ...history[existingIdx],
        dishes_json: dishesList,
        total_dishes: totalDishes,
        notes
      };
    } else {
      history.unshift({
        id: Date.now(),
        menu_date: menuDate,
        dishes_json: dishesList,
        total_dishes: totalDishes,
        notes,
        created_at: new Date().toISOString()
      });
    }

    return NextResponse.json(
      { success: true, message: 'Rapport du jour enregistré avec succès' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (error) {
    console.error('API menu-reports POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Impossible d’enregistrer le rapport.' },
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
      { error: 'Session expirée. Veuillez vous reconnecter.' },
      { status: 401, headers: { 'Cache-Control': 'no-store' } }
    );
  }
  try {
    const { searchParams } = new URL(request.url);
    const menuDate = searchParams.get('date');
    if (!menuDate || !isValidDateStr(menuDate)) {
      return NextResponse.json(
        { error: 'Date invalide (AAAA-MM-JJ requis).' },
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
    invalidateMenuHistoryCache();

    if (sql) {
      await sql`DELETE FROM daily_menu_history WHERE menu_date = ${menuDate}::date`;
      await recordAdminAuditLog('menu_report_deleted', menuDate, `Suppression rapport date ${menuDate}`, getClientIp(request));
      return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    } else {
      const history = getMemoryMenuHistory();
      const idx = history.findIndex(h => h.menu_date === menuDate);
      if (idx !== -1) history.splice(idx, 1);
      return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } });
    }
  } catch (error: any) {
    console.error('API menu-reports DELETE error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression' },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
