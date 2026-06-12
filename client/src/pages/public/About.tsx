import { BrandLogo } from "@/components/BrandLogo";

export function About() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="overflow-hidden rounded-2xl">
        <BrandLogo variant="hero" className="h-56 md:h-72" />
      </div>

      <h1 className="mt-10 text-3xl font-bold text-emerald-900">About Maleda Dairy</h1>
      <p className="mt-4 text-lg leading-relaxed text-stone-600">
        Maleda is an Ethiopian dairy company built on a simple promise: deliver natural, farm-fresh milk and dairy products that families and businesses can trust every single day.
      </p>

      <div className="mt-8 space-y-6 text-stone-600">
        <div>
          <h2 className="text-xl font-semibold text-stone-900">From Farm to Table</h2>
          <p className="mt-2 leading-relaxed">
            We work directly with farmers across the Debre Zeit, Bishoftu, and Modjo regions. Fresh milk is collected daily, processed with care, and packaged in convenient 500ml pouches — ready for shops, distributors, and households across Addis Ababa.
          </p>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Our Products</h2>
          <ul className="mt-2 list-inside list-disc space-y-1">
            <li>Fresh Milk 500ml — pure, pasteurized, farm fresh</li>
            <li>Flavored Yogurt — Mango, Strawberry, and Blueberry</li>
            <li>Butter and Ayib — traditional Ethiopian dairy favorites</li>
          </ul>
        </div>
        <div>
          <h2 className="text-xl font-semibold text-stone-900">Quality Is Our Guarantee</h2>
          <p className="mt-2 leading-relaxed">
            ጥራት ማረጋገጫችን ነው — quality is not just a slogan for us. Every batch is tracked from farmer collection through production, inventory, and delivery using our own management system built for transparency and consistency.
          </p>
        </div>
      </div>
    </div>
  );
}
