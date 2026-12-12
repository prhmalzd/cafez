import Link from "next/link";

import { CafeResults } from "@/components/cafe-results";
import { PublicShell } from "@/components/public-shell";
import { SponsoredBanner } from "@/components/sponsored-banner";
import { getActivePromotions, getApprovedCafes, getNewestProducts } from "@/lib/live-data";
import { formatToman } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [cafes, products, promotions] = await Promise.all([
    getApprovedCafes(), getNewestProducts(), getActivePromotions("home_hero"),
  ]);

  return (
    <PublicShell>
      <div className="container discovery-home">
        <CafeResults cafes={cafes} />
        {promotions.length > 0 && <SponsoredBanner promotions={promotions} />}
        {products.length > 0 && <section className="discovery-section" id="new-products">
          <h2>تازه‌های منو</h2>
          <div className="discovery-products">
            {products.map((item) => <Link className="discovery-product" key={item.id} href={`/cafes/${item.cafes.slug}/menu`}>
              {item.image_url && <img src={item.image_url} alt="" loading="lazy" />}
              <div><small>{item.cafes.name}</small><h3>{item.name}</h3><span>{formatToman(item.price_toman)}</span></div>
            </Link>)}
          </div>
        </section>}
      </div>
    </PublicShell>
  );
}
