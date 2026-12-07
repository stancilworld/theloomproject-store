const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 })

// "₹4,499" (or "₹4,499.50" with paise) in India; "$720" (or "$720.50") abroad.
export const formatPrice = (amount: number | null | undefined, currency: string | null | undefined = "inr") => {
  if (amount === null || amount === undefined) return ""
  const whole = Number.isInteger(amount)
  if ((currency ?? "inr").toLowerCase() === "usd") {
    return `$${amount.toLocaleString("en-US", { minimumFractionDigits: whole ? 0 : 2, maximumFractionDigits: 2 })}`
  }
  return `₹${whole ? inr.format(amount) : amount.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
]

const ordinal = (n: number) => {
  const tens = n % 100
  if (tens >= 11 && tens <= 13) {
    return "th"
  }
  return ["th", "st", "nd", "rd"][n % 10] ?? "th"
}

// "20th June, 2027" as parts, so the "th" can be shown raised. Dates are shown in IST.
export const postDateParts = (iso: string | null) => {
  if (!iso) {
    return null
  }
  const d = new Date(new Date(iso).getTime() + 5.5 * 60 * 60 * 1000)
  const day = d.getUTCDate()
  return { day, suffix: ordinal(day), rest: ` ${MONTHS[d.getUTCMonth()]}, ${d.getUTCFullYear()}` }
}

// "5 December 2026" (India time), for news and other dated pages.
export const newsDate = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }) : ""
