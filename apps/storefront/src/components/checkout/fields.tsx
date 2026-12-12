"use client"

import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react"
import { PasswordInput } from "./password-input"

// Form fields in The Loom Project style: square boxes with a black hairline and small bold
// capital labels, like the header box.
const box =
  "h-[46px] w-full border border-black bg-white px-3 text-[14px] outline-none placeholder:text-black/35 focus:shadow-[inset_0_0_0_1px_#000] disabled:bg-chalk disabled:text-black/50"

export function Field({
  label,
  error,
  hint,
  className = "",
  ...input
}: InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string | null; hint?: ReactNode }) {
  return (
    <label className={`flex flex-col gap-[6px] ${className}`}>
      <span className="caps">{label}</span>
      {input.type === "password" ? (
        <PasswordInput {...input} aria-invalid={!!error} className={`${box} ${error ? "border-love" : ""}`} />
      ) : (
        <input {...input} aria-invalid={!!error} className={`${box} ${error ? "border-love" : ""}`} />
      )}
      {error ? (
        <span className="text-[12px] font-medium text-love">{error}</span>
      ) : hint ? (
        <span className="text-[12px] text-black/60">{hint}</span>
      ) : null}
    </label>
  )
}

export function SelectField({
  label,
  error,
  options,
  className = "",
  ...select
}: SelectHTMLAttributes<HTMLSelectElement> & { label: string; error?: string | null; options: (string | { value: string; label: string })[] }) {
  return (
    <label className={`flex flex-col gap-[6px] ${className}`}>
      <span className="caps">{label}</span>
      <select {...select} aria-invalid={!!error} className={`${box} appearance-none bg-[length:12px] bg-[right_14px_center] bg-no-repeat ${error ? "border-love" : ""}`}
        style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='black' stroke-width='1.5'/%3E%3C/svg%3E\")" }}
      >
        <option value="">Choose…</option>
        {options.map((o) =>
          typeof o === "string" ? (
            <option key={o} value={o}>
              {o}
            </option>
          ) : (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          )
        )}
      </select>
      {error && <span className="text-[12px] font-medium text-love">{error}</span>}
    </label>
  )
}

export function PrimaryButton({ children, className = "", ...rest }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`btn btn-solid h-[52px] w-full disabled:opacity-60 ${className}`}
    >
      {children}
    </button>
  )
}

export const STATES = [
  "Andaman and Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu and Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya",
  "Mizoram", "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal",
]

// India Post / Delhivery spell some states differently.
export const matchState = (name: string | null | undefined) => {
  if (!name) return ""
  const n = name.toLowerCase().replace(/&/g, "and").replace(/\s+/g, " ").trim()
  return STATES.find((s) => s.toLowerCase() === n) ?? STATES.find((s) => n.startsWith(s.toLowerCase())) ?? ""
}
