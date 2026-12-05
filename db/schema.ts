import { index, integer, jsonb, pgTable, serial, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";

const created = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull().default(""), // scrypt
  createdAt: created(),
});

export const sessions = pgTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  adminId: integer("admin_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: created(),
});

export const loginAttempts = pgTable("login_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull().defaultNow(),
});

export type SizeChart = { columns: string[]; rows: Record<string, string[]> };

export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull().default(""),
  category: text("category").notNull(),
  price: integer("price").notNull(), // whole taka
  compareAt: integer("compare_at"),
  status: text("status").$type<"draft" | "active" | "archived">().notNull().default("draft"),
  fabric: text("fabric").notNull().default(""),
  gsm: integer("gsm"),
  fitNotes: text("fit_notes").notNull().default(""),
  labels: text("labels").array().notNull().default([]),
  sizes: text("sizes").array().notNull().default([]),
  sizeChart: jsonb("size_chart").$type<SizeChart>().notNull().default({ columns: [], rows: {} }),
  lowStockAt: integer("low_stock_at").notNull().default(3),
  createdAt: created(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const productColors = pgTable("product_colors", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  hex: text("hex").notNull(),
  position: integer("position").notNull().default(0),
});

export const variants = pgTable("variants", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  colorId: integer("color_id").notNull().references(() => productColors.id, { onDelete: "cascade" }),
  size: text("size").notNull(),
  sku: text("sku").notNull().default(""),
  stock: integer("stock").notNull().default(0),
  price: integer("price"), // overrides the product price
}, t => [uniqueIndex("variant_unique").on(t.productId, t.colorId, t.size)]);

export const uploads = pgTable("uploads", {
  id: serial("id").primaryKey(),
  url: text("url").notNull(),
  fileId: text("file_id").notNull(),
  provider: text("provider").$type<"imagekit" | "local">().notNull(),
  createdAt: created(),
});

export const productImages = pgTable("product_images", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").notNull().references(() => products.id, { onDelete: "cascade" }),
  uploadId: integer("upload_id").notNull().references(() => uploads.id, { onDelete: "cascade" }),
  colorId: integer("color_id").references(() => productColors.id, { onDelete: "set null" }),
  position: integer("position").notNull().default(0),
});

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone").notNull().unique(),
  email: text("email").notNull().default(""),
  address: text("address").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: created(),
});

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull().references(() => customers.id),
  status: text("status").$type<import("../lib/shared").OrderStatus>().notNull().default("pending"),
  paymentStatus: text("payment_status").$type<import("../lib/shared").PaymentStatus>().notNull().default("unpaid"),
  paymentMethod: text("payment_method").notNull().default("cod"),
  paymentRef: text("payment_ref").notNull().default(""), // transaction ID the customer sent for a bKash or Nagad payment
  paymentFrom: text("payment_from").notNull().default(""), // the number the money was sent from
  source: text("source").notNull().default("instagram"),
  shipName: text("ship_name").notNull(),
  shipPhone: text("ship_phone").notNull(),
  shipAddress: text("ship_address").notNull(),
  deliveryArea: text("delivery_area").notNull().default("dhaka"),
  subtotal: integer("subtotal").notNull(),
  deliveryFee: integer("delivery_fee").notNull().default(0),
  discount: integer("discount").notNull().default(0),
  total: integer("total").notNull(),
  notes: text("notes").notNull().default(""),
  createdAt: created(),
}, t => [index("orders_customer").on(t.customerId), index("orders_status").on(t.status)]);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  variantId: integer("variant_id").references(() => variants.id, { onDelete: "set null" }),
  productId: integer("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: text("product_name").notNull(),
  color: text("color").notNull(),
  size: text("size").notNull(),
  sku: text("sku").notNull().default(""),
  unitPrice: integer("unit_price").notNull(),
  quantity: integer("quantity").notNull(),
});

export const orderEvents = pgTable("order_events", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull().references(() => orders.id, { onDelete: "cascade" }),
  message: text("message").notNull(),
  createdAt: created(),
});

// Editable website content (landing page text, banner speed, section order). One row per setting.
export const siteSettings = pgTable("site_settings", {
  key: text("key").primaryKey(),
  value: jsonb("value").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Product categories. Products store the category name, so renaming here renames it on every product.
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: created(),
});

// Tags shown on product photos, such as "New drop". Products store the label text, so renaming here renames it on every product.
export const labels = pgTable("labels", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  createdAt: created(),
});
