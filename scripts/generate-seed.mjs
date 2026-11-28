// Generate supabase/migrations/<seed>_seed_home_content.sql from the app's
// default data modules. Run with: node scripts/generate-seed.mjs
import { writeFileSync } from 'node:fs'
import { DEFAULT_PRODUCTS } from '../src/data/products.js'
import { DEFAULT_PROJECTS } from '../src/data/projects.js'
import { DEFAULT_CATEGORIES } from '../src/data/categories.js'
import { DEFAULT_TEMPLATES } from '../src/data/templates.js'
import {
  DEFAULT_CLIENTS,
  DEFAULT_ORDERS,
  DEFAULT_SETTINGS,
} from '../src/data/defaults.js'

const TARGET = new URL(
  '../supabase/migrations/20261127040120_seed_home_content.sql',
  import.meta.url,
)

const str = (value) =>
  value === null || value === undefined ? 'null' : `'${String(value).replaceAll("'", "''")}'`
const num = (value) => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? String(parsed) : '0'
}
const json = (value) => `'${JSON.stringify(value).replaceAll("'", "''")}'::jsonb`
const bool = (value) => (value ? 'true' : 'false')
const phoneKey = (value) => String(value ?? '').replace(/\D/g, '')

const rows = []

function table(name, columns, records) {
  const values = records.map(
    (record, index) => `  (${columns.map((column) => column(record, index)).join(', ')})`,
  )
  rows.push(
    `-- ${name}\ninsert into public.${name} (${columns.map((column) => column.key).join(', ')}) values\n${values.join(',\n')}\non conflict (id) do nothing;\n`,
  )
}
const col = (key, value) => Object.assign((record) => value(record), { key })

table(
  'products',
  [
    col('id', (r) => str(r.id)),
    col('name', (r) => str(r.name)),
    col('category', (r) => str(r.category)),
    col('price', (r) => num(r.price)),
    col('image', (r) => str(r.image ?? null)),
    col('data', (r) => json(r)),
    col('sort_order', (_, i) => num(i)),
  ],
  DEFAULT_PRODUCTS,
)

table(
  'categories',
  [
    col('id', (r) => str(r.id)),
    col('slug', (r) => str(r.slug)),
    col('label', (r) => str(r.label)),
    col('image', (r) => str(r.image ?? null)),
    col('data', (r) => json(r)),
    col('sort_order', (_, i) => num(i)),
  ],
  DEFAULT_CATEGORIES,
)

table(
  'projects',
  [
    col('id', (r) => str(r.id)),
    col('name', (r) => str(r.name)),
    col('category', (r) => str(r.category)),
    col('year', (r) => str(r.year ?? null)),
    col('image', (r) => str(r.image ?? null)),
    col('data', (r) => json(r)),
    col('sort_order', (_, i) => num(i)),
  ],
  DEFAULT_PROJECTS,
)

table(
  'orders',
  [
    col('id', (r) => str(r.id)),
    col('order_date', (r) => str(r.date)),
    col('status', (r) => str(r.status)),
    col('total', (r) => num(r.total)),
    col('customer_phone', (r) => str(r.customer?.phone ?? null)),
    col('data', (r) => json(r)),
  ],
  DEFAULT_ORDERS,
)

table(
  'clients',
  [
    col('id', (r) => str(r.id)),
    col('name', (r) => str(r.name)),
    col('phone', (r) => str(r.phone ?? null)),
    col('phone_key', (r) => str(phoneKey(r.phone))),
    col('email', (r) => str(r.email ?? null)),
    col('data', (r) => json(r)),
  ],
  DEFAULT_CLIENTS,
)

table(
  'templates',
  [
    col('id', (r) => str(r.id)),
    col('type', (r) => str(r.type)),
    col('title', (r) => str(r.title)),
    col('is_default', (r) => bool(r.isDefault)),
    col('data', (r) => json(r)),
  ],
  DEFAULT_TEMPLATES,
)

rows.push(
  `-- app_settings\ninsert into public.app_settings (id, data) values\n  (1, ${json(DEFAULT_SETTINGS)})\non conflict (id) do nothing;\n`,
)

writeFileSync(
  TARGET,
  `-- Seed data generated from src/data/*.js by scripts/generate-seed.mjs.\n-- Edit the source modules, re-run the script, then push the migration.\n\n${rows.join('\n')}`,
  'utf8',
)

console.log(`Wrote ${TARGET.pathname}`)
