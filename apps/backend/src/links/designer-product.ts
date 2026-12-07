import ProductModule from "@medusajs/medusa/product"
import { defineLink } from "@medusajs/framework/utils"
import StudioModule from "../modules/studio"

// A designer has many products; each product has at most one designer.
export default defineLink(
  {
    linkable: ProductModule.linkable.product,
    isList: true,
  },
  StudioModule.linkable.designer
)
