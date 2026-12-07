import ProductModule from "@medusajs/medusa/product"
import { defineLink } from "@medusajs/framework/utils"
import StudioModule from "../modules/studio"

// An exhibition shows many products, and a product can appear in many exhibitions.
export default defineLink(
  {
    linkable: ProductModule.linkable.product,
    isList: true,
  },
  {
    linkable: StudioModule.linkable.exhibition,
    isList: true,
  }
)
