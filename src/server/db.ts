// Conexión SQLite (node:sqlite, sin dependencias nativas). Un único fichero en
// DATABASE_PATH; el esquema se crea y se siembra la primera vez que se abre.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { DATABASE_PATH } from 'astro:env/server';
import { seedProducts } from './seed';

const SCHEMA_V1 = /* sql */ `
  CREATE TABLE products (
    id               TEXT PRIMARY KEY,
    name             TEXT NOT NULL,
    film             TEXT NOT NULL DEFAULT '',
    year             INTEGER,
    director         TEXT NOT NULL DEFAULT '',
    tagline          TEXT NOT NULL DEFAULT '',
    description      TEXT NOT NULL DEFAULT '',
    price_cents      INTEGER NOT NULL CHECK (price_cents >= 0),
    discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent BETWEEN 0 AND 90),
    image            TEXT,
    art              TEXT NOT NULL,
    is_featured      INTEGER NOT NULL DEFAULT 0,
    released_at      TEXT NOT NULL,
    created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  );
  -- Como mucho una "última novedad".
  CREATE UNIQUE INDEX products_one_featured ON products (is_featured) WHERE is_featured = 1;

  CREATE TABLE product_stock (
    product_id TEXT NOT NULL REFERENCES products (id) ON DELETE CASCADE,
    size       TEXT NOT NULL,
    quantity   INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
    PRIMARY KEY (product_id, size)
  );

  -- Ventas (esquema inicial; la v3 lo sustituye).
  CREATE TABLE orders (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at     TEXT NOT NULL,
    customer_name  TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    status         TEXT NOT NULL CHECK (status IN ('paid', 'refunded')),
    subtotal_cents INTEGER NOT NULL,
    shipping_cents INTEGER NOT NULL,
    total_cents    INTEGER NOT NULL,
    is_demo        INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX orders_created_at ON orders (created_at);

  -- Nombre y precio copiados: el pedido no cambia si se edita o borra el producto.
  CREATE TABLE order_items (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id         INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
    product_id       TEXT,
    product_name     TEXT NOT NULL,
    size             TEXT NOT NULL,
    quantity         INTEGER NOT NULL CHECK (quantity > 0),
    unit_price_cents INTEGER NOT NULL
  );
  CREATE INDEX order_items_order ON order_items (order_id);
`;

/**
 * Migraciones en orden: la posición + 1 es la versión que dejan (PRAGMA user_version).
 * Solo se añaden al final; nunca se edita una ya publicada.
 */
const MIGRATIONS: ((conn: DatabaseSync) => void)[] = [
  // v1: catálogo, stock y pedidos. (Hasta la v3 también sembraba ventas de ejemplo en desarrollo.)
  (conn) => {
    conn.exec(SCHEMA_V1);
    seedProducts(conn);
  },
  // v2: ajustes de la tienda (portes de envío). Sin fila = valores por defecto.
  (conn) => {
    conn.exec(`
      CREATE TABLE settings (
        key        TEXT PRIMARY KEY,
        value      TEXT NOT NULL,
        updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
      );`);
  },
  // v3: pedidos reales desde la pasarela (datos de cliente, dirección, código y estados
  // pendiente/completado/cancelado). Se borran las ventas de ejemplo; las tablas antiguas
  // solo podían contener esas, pero se comprueba antes de tirarlas.
  (conn) => {
    const real = conn.prepare('SELECT COUNT(*) AS n FROM orders WHERE is_demo = 0').get() as { n: number };
    if (real.n > 0) throw new Error(`Migración 3: hay ${real.n} pedidos que no son de ejemplo; revísalos a mano.`);
    conn.exec(`
      DROP TABLE order_items;
      DROP TABLE orders;
      CREATE TABLE orders (
        id                INTEGER PRIMARY KEY AUTOINCREMENT,
        code              TEXT NOT NULL UNIQUE,    -- visible: CVLT-XXXXXX
        access_token      TEXT NOT NULL UNIQUE,    -- secreto: URL del recibo /pedido/<token>
        status            TEXT NOT NULL CHECK (status IN ('pending', 'completed', 'cancelled')),
        created_at        TEXT NOT NULL,
        completed_at      TEXT,
        cancelled_at      TEXT,
        email             TEXT NOT NULL,
        first_name        TEXT NOT NULL,
        last_name         TEXT NOT NULL,
        phone             TEXT NOT NULL,           -- E.164
        phone_consent_at  TEXT NOT NULL,           -- permiso para dárselo al transportista
        ship_street       TEXT NOT NULL,
        ship_extra        TEXT NOT NULL DEFAULT '',
        ship_city         TEXT NOT NULL,
        ship_province     TEXT NOT NULL,
        ship_postal_code  TEXT NOT NULL,
        billing           TEXT,                    -- JSON; NULL = la misma que la de envío
        subtotal_cents    INTEGER NOT NULL,
        shipping_cents    INTEGER NOT NULL,
        total_cents       INTEGER NOT NULL,
        delivery_min_days INTEGER NOT NULL,        -- plazo prometido al comprar
        delivery_max_days INTEGER NOT NULL,
        payment_method    TEXT NOT NULL,           -- 'simulated' hasta que llegue Stripe
        email_sent_at     TEXT,
        email_error       TEXT
      );
      CREATE INDEX orders_created_at ON orders (created_at);
      CREATE INDEX orders_status ON orders (status, created_at);

      -- Nombre, película y precio copiados: el pedido no cambia si se edita o borra el producto.
      CREATE TABLE order_items (
        id               INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id         INTEGER NOT NULL REFERENCES orders (id) ON DELETE CASCADE,
        product_id       TEXT,
        product_name     TEXT NOT NULL,
        product_film     TEXT NOT NULL DEFAULT '',
        size             TEXT NOT NULL,
        quantity         INTEGER NOT NULL CHECK (quantity > 0),
        unit_price_cents INTEGER NOT NULL
      );
      CREATE INDEX order_items_order ON order_items (order_id);`);
  },
];

let db: DatabaseSync | undefined;

export function getDb(): DatabaseSync {
  if (db) return db;
  const file = resolve(DATABASE_PATH);
  mkdirSync(dirname(file), { recursive: true });
  db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;');

  const { user_version } = db.prepare('PRAGMA user_version').get() as { user_version: number };
  for (let version = user_version; version < MIGRATIONS.length; version++) {
    transaction(() => {
      MIGRATIONS[version](db!);
      db!.exec(`PRAGMA user_version = ${version + 1}`);
    });
  }
  return db;
}

/** node:sqlite no trae helper de transacciones. */
export function transaction<T>(fn: () => T): T {
  const conn = db ?? getDb();
  conn.exec('BEGIN IMMEDIATE');
  try {
    const result = fn();
    conn.exec('COMMIT');
    return result;
  } catch (error) {
    conn.exec('ROLLBACK');
    throw error;
  }
}
