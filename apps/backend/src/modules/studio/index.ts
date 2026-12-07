import { Module } from "@medusajs/framework/utils"
import StudioModuleService from "./service"

// The Loom Project's editorial content that belongs to products: designers, exhibitions and
// the History chapters.
export const STUDIO_MODULE = "studio"

export default Module(STUDIO_MODULE, {
  service: StudioModuleService,
})
