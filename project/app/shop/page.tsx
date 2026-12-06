import type { Metadata } from "next"
import { PageHeader } from "@/components/page-header"
import { Footer } from "@/components/footer"
import { ShopCatalogue } from "@/components/shop-catalogue"

export const metadata: Metadata = {
  title: "Shop Solar & Backup Power Equipment | SYO Energy Solutions",
  description: "Browse solar panels, hybrid inverters, lithium batteries and power accessories from SYO Energy Solutions. Enquire and order through WhatsApp.",
}

export default function ShopPage() {
  return (
    <>
      <PageHeader />
      <ShopCatalogue />
      <Footer />
    </>
  )
}
