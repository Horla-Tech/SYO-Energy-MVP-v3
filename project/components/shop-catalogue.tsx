"use client"

import { useEffect, useMemo, useState } from "react"
import { ArrowUpRight, Battery, Grid2X2, MessageCircle, PackageSearch, Search, Sun, Zap } from "lucide-react"

type StoreCategory = {
  id: string
  name: string
  slug: string
  description: string | null
  parent_id: string | null
}

type PublicShopSettings = {
  whatsapp_number: string | null
  order_message_template: string | null
  show_prices: boolean
}

type StoreProduct = {
  id: string
  category_id: string | null
  brand: string | null
  product_name: string
  model: string | null
  sku: string | null
  specifications: Record<string, unknown> | null
  unit: string
  currency: string
  selling_price: number | null
  price_status: string
  shop_description: string | null
  shop_image_url: string | null
  allow_whatsapp_order: boolean
}

const WHATSAPP_NUMBER = "2348064263647"

function formatPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: currency || "NGN",
      maximumFractionDigits: 0,
    }).format(amount)
  } catch {
    return "₦" + Math.round(amount).toLocaleString("en-NG")
  }
}

function isUsableImage(value: string | null) {
  if (!value) return false
  return !/blank\.gif|placeholder|transparent|spacer|no[-_]?image/i.test(value)
}

function whatsappUrl(product: StoreProduct, whatsappNumber: string) {
  const lines = [
    "Hello SYO Energy Solutions, I am interested in this product:",
    (product.brand ? product.brand + " " : "") + product.product_name,
    product.model ? "Model: " + product.model : "",
    product.sku ? "SKU: " + product.sku : "",
    "Please confirm the current price and availability."
  ].filter(Boolean)
  return "https://wa.me/" + whatsappNumber.replace(/\\D/g, "") + "?text=" + encodeURIComponent(lines.join("\n"))
}

function specificationEntries(specifications: StoreProduct["specifications"]) {
  if (!specifications || typeof specifications !== "object" || Array.isArray(specifications)) return []
  return Object.entries(specifications)
    .filter(([, value]) => value !== null && value !== undefined && String(value).trim() !== "")
    .slice(0, 3)
}

export function ShopCatalogue() {
  const [products, setProducts] = useState<StoreProduct[]>([])
  const [categories, setCategories] = useState<StoreCategory[]>([])
  const [query, setQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState("all")
  const [sort, setSort] = useState("name")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [whatsappNumber, setWhatsappNumber] = useState(WHATSAPP_NUMBER)
  const [showPrices, setShowPrices] = useState(true)

  useEffect(() => {
    let active = true

    async function loadCatalogue() {
      setLoading(true)
      setError("")
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const publishableKey =
        process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

      if (!supabaseUrl || !publishableKey) {
        setError("The shop catalogue connection has not been configured yet.")
        setLoading(false)
        return
      }

      try {
        const base = supabaseUrl.replace(/\/+$/, "")
        const headers = {
          apikey: publishableKey,
          Accept: "application/json",
        }
        const productParams = new URLSearchParams({
          select: "id,category_id,brand,product_name,model,sku,specifications,unit,currency,selling_price,price_status,shop_description,shop_image_url,allow_whatsapp_order",
          is_active: "eq.true",
          is_published: "eq.true",
          order: "product_name.asc",
        })
        const categoryParams = new URLSearchParams({
          select: "id,name,slug,description,parent_id",
          order: "name.asc",
        })
        const settingsParams = new URLSearchParams({
          select: "whatsapp_number,order_message_template,show_prices",
          shop_enabled: "eq.true",
          limit: "1",
        })

        const responses = await Promise.all([
          fetch(base + "/rest/v1/products?" + productParams.toString(), { headers, cache: "no-store" }),
          fetch(base + "/rest/v1/product_categories?" + categoryParams.toString(), { headers, cache: "no-store" }),
          fetch(base + "/rest/v1/shop_settings?" + settingsParams.toString(), { headers, cache: "no-store" }),
        ])

        if (!responses[0].ok) throw new Error("Product catalogue request failed (" + responses[0].status + ").")
        if (!responses[1].ok) throw new Error("Product categories request failed (" + responses[1].status + ").")
        if (!responses[2].ok) throw new Error("Shop contact settings request failed (" + responses[2].status + ").")

        const productRows = await responses[0].json() as StoreProduct[]
        const categoryRows = await responses[1].json() as StoreCategory[]
        const settingsRows = await responses[2].json() as PublicShopSettings[]

        if (active) {
          setProducts(Array.isArray(productRows) ? productRows : [])
          setCategories(Array.isArray(categoryRows) ? categoryRows : [])
          const publicSettings = Array.isArray(settingsRows) ? settingsRows[0] : null
          if (publicSettings?.whatsapp_number) setWhatsappNumber(publicSettings.whatsapp_number)
          if (typeof publicSettings?.show_prices === "boolean") setShowPrices(publicSettings.show_prices)
        }
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "Could not load the shop catalogue.")
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadCatalogue()
    return () => { active = false }
  }, [])

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase()
    const result = products.filter(product => {
      const matchesCategory = selectedCategory === "all" || product.category_id === selectedCategory
      const text = [
        product.brand,
        product.product_name,
        product.model,
        product.sku,
        product.shop_description,
        JSON.stringify(product.specifications || {}),
      ].join(" ").toLowerCase()
      return matchesCategory && (!normalizedQuery || text.includes(normalizedQuery))
    })

    if (sort === "price-low") {
      result.sort((a, b) => (a.selling_price ?? Number.MAX_SAFE_INTEGER) - (b.selling_price ?? Number.MAX_SAFE_INTEGER))
    } else if (sort === "price-high") {
      result.sort((a, b) => (b.selling_price ?? -1) - (a.selling_price ?? -1))
    } else {
      result.sort((a, b) => a.product_name.localeCompare(b.product_name))
    }
    return result
  }, [products, query, selectedCategory, sort])

  const buyingAdviceUrl = "https://wa.me/" + whatsappNumber.replace(/\\D/g, "") + "?text=" + encodeURIComponent("Hello SYO Energy Solutions, I would like help choosing solar and backup power equipment.")

  return (
    <main className="min-h-screen pt-16">
      <section className="border-b border-border bg-secondary/30 py-14 lg:py-20">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">SYO Equipment Store</p>
            <h1 className="mt-3 text-4xl font-serif font-medium tracking-tight text-balance sm:text-5xl lg:text-6xl">
              Reliable equipment. <span className="italic">Power on your terms.</span>
            </h1>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-muted-foreground">
              Explore solar panels, hybrid inverters, lithium batteries and installation essentials.
              Ask our team to confirm the right configuration, current price and availability.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href={buyingAdviceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
                <MessageCircle className="h-4 w-4"/> Get buying advice
              </a>
              <a href="/contact" className="inline-flex items-center gap-2 rounded-full border border-border bg-background px-5 py-3 text-sm font-semibold transition-colors hover:bg-secondary">
                Request an installation quote
                <ArrowUpRight className="h-4 w-4"/>
              </a>
            </div>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[
              { icon: Sun, label: "Solar panels", text: "Modules and mounting essentials" },
              { icon: Battery, label: "Energy storage", text: "Lithium batteries and backup" },
              { icon: Zap, label: "Power conversion", text: "Hybrid inverters and controllers" },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-3 rounded-xl border border-border bg-background/80 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-accent/10 text-accent">
                  <item.icon className="h-5 w-5"/>
                </div>
                <div>
                  <p className="font-semibold">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-10 lg:py-14">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-accent">Browse the catalogue</p>
              <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">Equipment and products</h2>
              <p className="mt-2 text-sm text-muted-foreground">Only products published by SYO appear here. Supplier reference prices remain private.</p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block min-w-0 sm:w-80">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"/>
                <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search brand, model or product" className="w-full rounded-lg border border-input bg-background py-3 pl-9 pr-3 text-sm outline-none focus:ring-2 focus:ring-ring"/>
              </label>
              <select value={sort} onChange={event => setSort(event.target.value)} className="rounded-lg border border-input bg-background px-3 py-3 text-sm">
                <option value="name">Sort: Product name</option>
                <option value="price-low">Price: Low to high</option>
                <option value="price-high">Price: High to low</option>
              </select>
            </div>
          </div>

          {categories.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              <button onClick={() => setSelectedCategory("all")} className={"rounded-full px-4 py-2 text-sm font-medium transition-colors " + (selectedCategory === "all" ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}>
                All products
              </button>
              {categories.map(category => (
                <button key={category.id} onClick={() => setSelectedCategory(category.id)} className={"rounded-full px-4 py-2 text-sm font-medium transition-colors " + (selectedCategory === category.id ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground")}>
                  {category.name}
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 flex items-center justify-between text-xs text-muted-foreground">
            <span>{loading ? "Loading catalogue…" : filteredProducts.length + " product" + (filteredProducts.length === 1 ? "" : "s")}</span>
            <span className="inline-flex items-center gap-1"><Grid2X2 className="h-3.5 w-3.5"/> WhatsApp checkout</span>
          </div>

          {error && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
              {error} The catalogue will be available once the Cloudflare environment is connected to the SYO Supabase project.
            </div>
          )}

          {loading && <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"><div className="h-80 animate-pulse rounded-2xl bg-secondary"/><div className="h-80 animate-pulse rounded-2xl bg-secondary"/><div className="h-80 animate-pulse rounded-2xl bg-secondary"/></div>}

          {!loading && !error && products.length === 0 && (
            <div className="mt-8 rounded-2xl border border-dashed border-border px-6 py-16 text-center">
              <PackageSearch className="mx-auto h-10 w-10 text-muted-foreground"/>
              <h3 className="mt-4 text-xl font-semibold">Our product catalogue is being prepared</h3>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                We are preparing verified equipment listings and current SYO selling prices. Contact our team for product recommendations, pricing and availability in the meantime.
              </p>
              <a href={buyingAdviceUrl} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground">
                <MessageCircle className="h-4 w-4"/> Enquire on WhatsApp
              </a>
            </div>
          )}

          {!loading && !error && products.length > 0 && filteredProducts.length === 0 && (
            <div className="mt-8 rounded-xl bg-secondary/60 p-10 text-center text-sm text-muted-foreground">
              No published products match this search. Try another product name or category.
            </div>
          )}

          {!loading && !error && filteredProducts.length > 0 && (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map(product => {
                const imageIsUsable = isUsableImage(product.shop_image_url)
                const canShowPrice = showPrices && product.selling_price !== null && product.price_status === "supplier_confirmed"
                return (
                  <article key={product.id} className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all hover:-translate-y-1 hover:shadow-lg">
                    <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden bg-secondary/50 p-5">
                      {imageIsUsable ? (
                        <img src={product.shop_image_url || ""} alt={(product.brand || "") + " " + product.product_name} loading="lazy" className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"/>
                      ) : (
                        <div className="flex flex-col items-center gap-2 text-muted-foreground"><PackageSearch className="h-9 w-9"/><span className="text-xs">Product image coming soon</span></div>
                      )}
                      {product.brand && <span className="absolute left-3 top-3 rounded-full bg-background/90 px-3 py-1 text-xs font-semibold shadow-sm">{product.brand}</span>}
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <div className="text-xs text-muted-foreground">{product.model ? "Model: " + product.model : product.sku ? "SKU: " + product.sku : "SYO equipment catalogue"}</div>
                      <h3 className="mt-2 text-lg font-semibold leading-snug">{product.product_name}</h3>
                      {product.shop_description && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted-foreground">{product.shop_description}</p>}
                      {specificationEntries(product.specifications).length > 0 && (
                        <div className="mt-4 flex flex-wrap gap-2">
                          {specificationEntries(product.specifications).map(([key, value]) => <span key={key} className="rounded-md bg-secondary px-2.5 py-1 text-[11px] text-muted-foreground">{key.replace(/_/g, " ")}: {String(value)}</span>)}
                        </div>
                      )}
                      <div className="mt-auto pt-5">
                        <div className="flex items-end justify-between gap-3">
                          <div>
                            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{canShowPrice ? "SYO selling price" : "Current price"}</p>
                            <p className="mt-1 text-xl font-semibold">{canShowPrice ? formatPrice(Number(product.selling_price), product.currency) : "Request price"}</p>
                          </div>
                          <span className="text-right text-[11px] text-muted-foreground">Availability<br/>confirmed on request</span>
                        </div>
                        {product.allow_whatsapp_order ? (
                          <a href={whatsappUrl(product, whatsappNumber)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-90">
                            <MessageCircle className="h-4 w-4"/> Enquire on WhatsApp
                          </a>
                        ) : (
                          <a href="/contact" className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full border border-border px-4 py-3 text-sm font-semibold">
                            Contact SYO <ArrowUpRight className="h-4 w-4"/>
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </div>
      </section>
    </main>
  )
}
