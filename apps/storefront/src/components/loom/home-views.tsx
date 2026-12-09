import Link from "next/link"
import { type GridProduct, ProductGrid } from "./product-grid"

export type HomeHero = { handle: string; title: string; sub: string | null; price: string | null; image: string }

// The homepage: one piece large, the opening words beside it, then the whole collection.
export function HomeViews({
  hero,
  grid,
  intro,
  footer,
}: {
  hero: HomeHero | null
  grid: GridProduct[]
  intro: { title: string | null; body: string | null }
  footer: React.ReactNode
}) {
  return (
    <>
      <section className="lp-hero" aria-labelledby="home-title">
        <div className="lp-hero-text">
          <h1 id="home-title" className="font-serif text-[46px] leading-[1.02] tracking-[-0.015em] lg:text-[clamp(56px,5.6vw,92px)]">
            {intro.title || (
              <>
                Furniture, <em>woven</em> by hand.
              </>
            )}
          </h1>
          {intro.body && <p className="mt-6 max-w-[42ch] text-[15px] leading-[1.55] text-black/70">{intro.body}</p>}
          <Link href="/shop" className="lp-thread-link mt-9">
            See the collection
          </Link>
        </div>
        {hero && (
          <Link href={`/products/${hero.handle}`} className="lp-hero-piece group">
            {/* eslint-disable-next-line @next/next/no-img-element -- the cut-out piece, contained */}
            <img src={hero.image} alt={hero.title} fetchPriority="high" />
            <span className="lp-hero-caption">
              <span className="font-serif text-[20px]">{hero.title}</span>
              <span className="text-black/55">{[hero.sub, hero.price].filter(Boolean).join(" · ")}</span>
            </span>
          </Link>
        )}
      </section>
      <section aria-labelledby="home-collection">
        <div className="flex items-baseline justify-between px-[var(--edge)] pb-2 pt-16">
          <h2 id="home-collection" className="font-serif text-[30px] tracking-[-0.01em] lg:text-[40px]">
            The collection
          </h2>
          <Link href="/shop" className="caps underline-offset-4 hover:underline">
            Shop all {grid.length}
          </Link>
        </div>
        <ProductGrid products={grid} />
      </section>
      {footer}
    </>
  )
}
