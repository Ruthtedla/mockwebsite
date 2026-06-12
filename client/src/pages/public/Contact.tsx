import { Mail, Phone, MapPin, MessageCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui";

const phones = ["+251921261683", "+251911529767", "+251911251601"];

export function Contact() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <h1 className="text-3xl font-bold text-emerald-900">Contact Us</h1>
      <p className="mt-2 text-stone-600">We&apos;d love to hear from you. Reach out for orders, distribution, or any questions.</p>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <Phone className="h-8 w-8 text-emerald-700" />
          <h2 className="mt-4 font-semibold">Phone &amp; WhatsApp</h2>
          <ul className="mt-3 space-y-2">
            {phones.map((p) => (
              <li key={p}>
                <a href={`tel:${p}`} className="text-emerald-700 hover:underline">{p}</a>
              </li>
            ))}
          </ul>
          <a
            href="https://wa.me/251941973738"
            target="_blank"
            rel="noreferrer"
            className="mt-4 inline-flex items-center gap-2 text-sm font-medium text-emerald-700 hover:underline"
          >
            <MessageCircle className="h-4 w-4" /> Chat on WhatsApp
          </a>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <Mail className="h-8 w-8 text-emerald-700" />
          <h2 className="mt-4 font-semibold">Email</h2>
          <a href="mailto:maledamilk@gmail.com" className="mt-3 block text-emerald-700 hover:underline">
            maledamilk@gmail.com
          </a>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm md:col-span-2">
          <MapPin className="h-8 w-8 text-emerald-700" />
          <h2 className="mt-4 font-semibold">Location</h2>
          <p className="mt-3 text-stone-600">Addis Ababa, Ethiopia</p>
          <p className="mt-1 text-sm text-stone-500">Serving shops and distributors across the capital and surrounding areas.</p>
        </div>
      </div>

      <div className="mt-10 rounded-2xl bg-emerald-800 p-8 text-center text-white">
        <h2 className="text-xl font-bold">Want to place an order?</h2>
        <p className="mt-2 text-emerald-100">Order online and we&apos;ll call you to confirm.</p>
        <Link to="/shop" className="mt-4 inline-block">
          <Button size="lg" className="bg-white text-emerald-800 hover:bg-emerald-50">Order Now</Button>
        </Link>
      </div>
    </div>
  );
}
