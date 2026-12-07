import { model } from "@medusajs/framework/utils"

// A designer, maker or studio behind products (website: /designers and /designers/<handle>).
// The bio uses the same light formatting as help pages: blank lines split paragraphs,
// "## " starts a heading, "- " a list item, **bold**, *italic* and [text](https://...) links.
const Designer = model.define("designer", {
  id: model.id({ prefix: "dsgn" }).primaryKey(),
  name: model.text().searchable(),
  handle: model.text().unique(),
  // A short line under the name, e.g. "Designer", "Master weaver" or "Studio".
  role: model.text().nullable(),
  // Where they work, e.g. "Jaipur, India".
  location: model.text().nullable(),
  // Free text: a year ("1984") or a period ("since 2011").
  since: model.text().nullable(),
  portrait_url: model.text().nullable(),
  bio: model.text().default(""),
  website_url: model.text().nullable(),
  instagram_url: model.text().nullable(),
  rank: model.number().default(0),
  is_published: model.boolean().default(true),
})

export default Designer
