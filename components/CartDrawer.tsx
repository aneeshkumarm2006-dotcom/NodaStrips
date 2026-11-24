"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CART_DRAWER as C, DUO_PRODUCTS } from "@/lib/brand";
import { getPhoto } from "@/lib/photos";
import { useCart } from "./CartProvider";
import { useCurrency } from "./CurrencyProvider";
import { Stepper } from "./SubscribeUpsell";

/**
 * The cart drawer, on Cymbiotika's (Nov 23 2026 doc: "when we click on our
 * cart, can we have the same view but just have energy and sleep products
 * displayed in a similar format"). The header's cart opens it from the
 * right, a rounded panel inset from the edge of the screen over a dimmed
 * page:
 *
 *   EMPTY   "Your Cart" and a round close; "Nothing in your cart yet"
 *           with a line under it; a row of product cards — Energy & Focus
 *           and Sleep only — that swipes, with dots and arrows; Shop All.
 *   FULL    the lines, each with its quantity and Remove; the subtotal;
 *           View cart, for the full cart page and its subscribe offers.
 *
 * Esc, the close button or a click on the page shuts it, and so does
 * moving to another page.
 */
export function CartDrawer() {
  const { lines, count, subtotal, setQty, remove, drawerOpen: open, setDrawerOpen } = useCart();
  const { money } = useCurrency();
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const opener = useRef<Element | null>(null);

  const close = () => setDrawerOpen(false);

  // Shut on navigation
  useEffect(() => {
    setDrawerOpen(false);
  }, [pathname, setDrawerOpen]);

  // Focus in on open, back to the cart button on close; Esc; no page scroll
  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = overflow;
      (opener.current as HTMLElement | null)?.focus?.();
    };
  }, [open, setDrawerOpen]);

  return (
    <div
      className={`fixed inset-0 z-[80] ${open ? "" : "pointer-events-none"}`}
      inert={!open}
      aria-hidden={!open}
    >
      {/* The page, dimmed */}
      <div
        onClick={close}
        className="absolute inset-0 bg-ink/45 transition-opacity duration-500 [transition-timing-function:var(--ease-quiet)]"
        style={{ opacity: open ? 1 : 0 }}
      />

      <div
        role="dialog"
        aria-modal="true"
        // Any link shuts it, even one to the page already open
        onClick={(e) => (e.target as Element).closest("a") && close()}
        aria-labelledby="cart-drawer-heading"
        className="absolute inset-y-2 right-2 flex w-[calc(100%-1rem)] max-w-[34rem] flex-col overflow-hidden rounded-2xl bg-bone-deep text-ink shadow-[0_20px_60px_rgba(0,0,0,0.18)] transition-transform duration-500 [transition-timing-function:cubic-bezier(0.22,1,0.36,1)]"
        style={{ transform: open ? "none" : "translateX(calc(100% + 1rem))" }}
      >
        <div className="flex items-center justify-between px-7 pb-4 pt-6">
          <h2 id="cart-drawer-heading" className="display text-[2rem] leading-none">
            {C.title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={close}
            aria-label={C.close}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-white transition-colors hover:bg-white/70"
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden="true">
              <path d="M3 3l10 10M13 3L3 13" stroke="currentColor" strokeWidth="1.4" />
            </svg>
          </button>
        </div>

        {count === 0 ? (
          <EmptyCart />
        ) : (
          <>
            <ul className="flex-1 overflow-y-auto px-7">
              {lines.map((line) => {
                const { product, option, qty } = line;
                const photo = getPhoto(product.card);
                return (
                  <li key={line.key} className="flex gap-4 border-b border-ink/10 py-5">
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-tan">
                      {photo && (
                        <Image src={photo.src} alt="" fill sizes="80px" className="object-cover" />
                      )}
                    </div>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-[0.9375rem] leading-snug">{product.title}</p>
                          <p className="mt-1 text-xs text-ink-soft">{option.short}</p>
                        </div>
                        <p className="shrink-0 text-sm">
                          {option.compareAt && (
                            <s className="mr-1.5 text-ink-soft">{money(option.compareAt * qty)}</s>
                          )}
                          {money(option.price * qty)}
                        </p>
                      </div>
                      <div className="mt-3 flex items-center gap-4">
                        <Stepper
                          qty={qty}
                          label={`${product.name}, ${option.name}`}
                          onChange={(n) => setQty(line.key, n)}
                        />
                        <button
                          type="button"
                          onClick={() => remove(line.key)}
                          className="micro link-quiet text-ink-soft hover:text-ink"
                        >
                          {C.remove}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className="border-t border-ink/10 px-7 pb-7 pt-5">
              <div className="flex items-baseline justify-between text-base">
                <span>{C.subtotal}</span>
                <span className="font-medium">{money(subtotal, { cents: true })}</span>
              </div>
              <p className="mt-1 text-xs text-ink-soft">{C.shipping}</p>
              <Link
                href="/cart"
                className="mt-5 flex h-13 w-full items-center justify-center rounded-full bg-brand-deep py-4 text-[1.0625rem] text-bone transition-colors duration-500 [transition-timing-function:var(--ease-quiet)] hover:bg-ink"
              >
                {C.viewCart}
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** Cymbiotika's empty cart: a line, the products to swipe through, Shop All */
function EmptyCart() {
  const { money } = useCurrency();
  const rail = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);

  const go = (i: number) => {
    const el = rail.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    el.scrollTo({ left: card.offsetLeft - el.offsetLeft, behavior: "smooth" });
  };

  const onScroll = () => {
    const el = rail.current;
    const card = el?.children[0] as HTMLElement | undefined;
    if (!el || !card) return;
    setActive(Math.round(el.scrollLeft / (card.clientWidth + 16)));
  };

  return (
    <div className="flex flex-1 flex-col overflow-y-auto pb-8">
      <div className="px-7 pt-[clamp(2rem,9vh,6rem)] text-center">
        <p className="display text-[1.6rem] leading-tight">{C.empty}</p>
        <p className="mt-3 text-[1.0625rem] font-light text-ink-soft">{C.emptyLine}</p>
      </div>

      <ul
        ref={rail}
        onScroll={onScroll}
        aria-label={C.products}
        className="mt-10 flex shrink-0 snap-x snap-mandatory gap-4 overflow-x-auto scroll-pl-7 px-7 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {DUO_PRODUCTS.map((product) => {
          const photo = getPhoto(product.card);
          return (
            <li key={product.slug} className="w-[62%] shrink-0 snap-start">
              <Link
                href={`/shop/${product.slug}`}
                className="group relative block aspect-[4/5] overflow-hidden rounded-2xl bg-tan"
              >
                {photo && (
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    sizes="(min-width: 34rem) 21rem, 62vw"
                    className="object-cover transition-transform duration-700 [transition-timing-function:var(--ease-quiet)] group-hover:scale-[1.03]"
                  />
                )}
                <span className="absolute left-5 top-5 rounded-full bg-white/85 px-3 py-1.5 text-[0.9375rem] backdrop-blur-sm">
                  {product.title}
                </span>
                <span className="absolute bottom-5 left-5 rounded-full bg-white/85 px-3 py-1.5 text-sm backdrop-blur-sm">
                  {C.from} {money(product.price)}
                </span>
                <span
                  aria-hidden="true"
                  className="absolute bottom-5 right-5 flex h-11 w-11 items-center justify-center rounded-full bg-white transition-transform duration-500 [transition-timing-function:var(--ease-quiet)] group-hover:translate-x-0.5"
                >
                  →
                </span>
              </Link>
            </li>
          );
        })}
        {/* Room after the last card so it can snap to the start */}
        <li aria-hidden="true" className="w-[30%] shrink-0" />
      </ul>

      <div className="mt-6 flex items-center justify-between px-7">
        <div className="flex items-center gap-1.5">
          {DUO_PRODUCTS.map((p, i) => (
            <button
              key={p.slug}
              type="button"
              onClick={() => go(i)}
              aria-label={`${C.showProduct} ${p.title}`}
              aria-current={active === i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                active === i ? "w-6 bg-ink" : "w-1.5 bg-ink/30"
              }`}
            />
          ))}
        </div>
        <div className="flex gap-3">
          {([-1, 1] as const).map((dir) => (
            <button
              key={dir}
              type="button"
              onClick={() => go(Math.max(0, Math.min(DUO_PRODUCTS.length - 1, active + dir)))}
              aria-label={dir < 0 ? C.prev : C.next}
              className="flex h-11 w-11 items-center justify-center rounded-full border border-ink/25 transition-colors hover:bg-ink/5"
            >
              <span aria-hidden="true">{dir < 0 ? "←" : "→"}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-auto flex justify-center px-7 pt-10">
        <Link
          href="/shop"
          className="rounded-full bg-brand-deep px-7 py-4 text-[1.0625rem] font-medium text-bone transition-colors duration-500 [transition-timing-function:var(--ease-quiet)] hover:bg-ink"
        >
          {C.shopAll}
        </Link>
      </div>
    </div>
  );
}
