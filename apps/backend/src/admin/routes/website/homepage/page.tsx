import { defineRouteConfig } from "@medusajs/admin-sdk"
import { House } from "@medusajs/icons"
import { ContentEditor, type SectionConfig } from "../../../lib/content-editor"

// The homepage sections, in the order they appear on the page.
const SECTIONS: SectionConfig[] = [
  {
    key: "intro",
    name: "Words under the logo",
    help: "The homepage opens with your logo in the middle of the floating products. A short line can sit under it, e.g. “Woven furniture, made by hand.”",
    fields: ["title", "body"],
    many: false,
    labels: { title: "Line under the logo", body: "Smaller second line (optional)" },
  },
  {
    key: "newsletter",
    name: "Newsletter",
    help: "The sign-up box that opens from Newsletter in the menu.",
    fields: ["title", "body", "link_label"],
    many: false,
    labels: { link_label: "Button" },
  },
]

const HomepagePage = () => (
  <ContentEditor
    page="home"
    title="Homepage"
    intro="Edit every section of the homepage. Changes appear on the website within a minute."
    sections={SECTIONS}
  />
)

export const config = defineRouteConfig({
  label: "Homepage",
  icon: House,
  rank: 1,
})

export default HomepagePage
