import { MedusaService } from "@medusajs/framework/utils"
import Chapter from "./models/chapter"
import Designer from "./models/designer"
import Exhibition from "./models/exhibition"

class StudioModuleService extends MedusaService({
  Chapter,
  Designer,
  Exhibition,
}) {}

export default StudioModuleService
