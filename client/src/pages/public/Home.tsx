import { Link } from "react-router-dom";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui";
import { Droplets, Leaf, Truck } from "lucide-react";

export function Home() {
  return (
    <div>
      <section className="relative overflow-hidden bg-stone-900 text-white">
        <div className="absolute inset-0 opacity-40">
          <BrandLogo variant="hero" />
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-emerald-950/90 via-emerald-900/70 to-transparent" />
        <div className="relative mx-auto max-w-6xl px-4 py-24 md:py-32">
          <p className="text-sm font-medium uppercase tracking-widest text-emerald-300">ማለዳ · Maleda</p>
          <h1 className="mt-4 max-w-2xl text-4xl font-bold leading-tight md:text-5xl">
            Enjoy Every Last Drop
          </h1>
          <p className="mt-2 text-lg text-emerald-200">እስከ መጨረሻው ጠብታ የሚያጣጥሙት</p>
          <p className="mt-6 max-w-xl text-lg text-stone-200">
            Natural &amp; farm fresh milk from Ethiopian pastures. Premium yogurt, butter, and ayib 
            delivered to your shop or doorstep.
          </p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link to="/shop"><Button size="lg" className="bg-amber-500 hover:bg-amber-600">Order Now</Button></Link>
            <Link to="/about"><Button size="lg" variant="secondary">Our Story</Button></Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-2xl font-bold text-emerald-900">Why Maleda?</h2>
        <div className="mt-10 grid gap-8 md:grid-cols-3">
          {[
            { icon: Leaf, title: "Farm Fresh", desc: "Milk collected daily from trusted local farmers across Debre Zeit, Bishoftu, and Modjo." },
            { icon: Droplets, title: "Pure Quality", desc: "No compromises fresh 500ml milk pouches and creamy yogurt in Mango, Strawberry, and Blueberry." },
            { icon: Truck, title: "Reliable Delivery", desc: "Serving shops and distributors across Addis Ababa with consistent supply you can count on." },
          ].map(({ icon: Icon, title, desc }) => (
            <div key={title} className="rounded-2xl border border-stone-200 bg-white p-6 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                <Icon className="h-7 w-7" />
              </div>
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-stone-600">{desc}</p>
            </div>
          
          ))}
        </div>
      </section>

      <section className="bg-emerald-800 py-16 text-white">
        <div className="mx-auto max-w-6xl px-4 text-center">
          <h2 className="text-2xl font-bold">Ready to order?</h2>
          <p className="mt-2 text-emerald-100">Place your order online — we&apos;ll confirm by phone.</p>
          <Link to="/shop" className="mt-6 inline-block">
            <Button size="lg" className="bg-white text-emerald-800 hover:bg-emerald-50">Browse Products</Button>
          </Link>
        </div>
      </section>
    </div>
  );
}
