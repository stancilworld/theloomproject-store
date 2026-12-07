import { model } from "@medusajs/framework/utils"

// A show, fair, installation or pop-up the products took part in (website: /exhibitions).
// images: [{ url, caption }] in display order; the cover is the picture on the grid.
const Exhibition = model.define("exhibition", {
  id: model.id({ prefix: "exhb" }).primaryKey(),
  title: model.text().searchable(),
  handle: model.text().unique(),
  venue: model.text().nullable(),
  city: model.text().nullable(),
  country: model.text().nullable(),
  year: model.number().nullable(),
  starts_on: model.dateTime().nullable(),
  ends_on: model.dateTime().nullable(),
  cover_url: model.text().nullable(),
  images: model.json().nullable(),
  body: model.text().default(""),
  rank: model.number().default(0),
  is_published: model.boolean().default(true),
})

export default Exhibition
