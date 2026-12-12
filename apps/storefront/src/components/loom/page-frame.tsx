// A plain page (bag, checkout, account, help…): the room the header box needs at the top, the
// title in big bold capitals over a black rule, then the page.
export function PageFrame({
  title,
  eyebrow,
  aside,
  width = "wide",
  children,
}: {
  title?: React.ReactNode
  eyebrow?: React.ReactNode
  aside?: React.ReactNode
  width?: "wide" | "narrow" | "text"
  children: React.ReactNode
}) {
  const max = width === "narrow" ? "max-w-[620px]" : width === "text" ? "max-w-[880px]" : "max-w-[1360px]"
  return (
    <section className={`mx-auto ${max} px-[var(--edge)] pb-28 pt-[calc(var(--bar-h)+28px)] lg:pt-[calc(var(--bar-h)+48px)]`}>
      {title && (
        <div className="mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-black pb-4 lg:mb-10">
          <div className="min-w-0">
            {eyebrow && <p className="caps mb-2">{eyebrow}</p>}
            <h1 className="text-[36px] font-bold leading-[1.05] tracking-[-0.02em] lg:text-[52px]">{title}</h1>
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  )
}
