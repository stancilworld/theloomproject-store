import { model } from "@medusajs/framework/utils"

// One chapter of the brand's History page (website: /history and /history/<handle>): a
// title, a short label such as a year, the text, and pictures with captions shown beside it.
// images: [{ url, caption }] in display order.
const Chapter = model.define("chapter", {
  id: model.id({ prefix: "chap" }).primaryKey(),
  title: model.text(),
  handle: model.text().unique(),
  eyebrow: model.text().nullable(),
  body: model.text().default(""),
  images: model.json().nullable(),
  rank: model.number().default(0),
  is_published: model.boolean().default(true),
})

export default Chapter
