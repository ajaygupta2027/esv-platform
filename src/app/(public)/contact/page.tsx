import type { Metadata } from "next";
import { ContactForm } from "@/components/public/contact-form";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <main className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-3xl font-bold text-navy-900">
          Contact
        </h1>
        <p className="mt-3 text-sm leading-6 text-navy-700/80">
          Franchise, certificate verification ya kisi bhi sawal ke liye message
          chhodein. Working din me 24 ghante ke andar reply karte hain.
        </p>
        <div className="mt-6 space-y-2 text-sm text-navy-700/90">
          <p>
            <b>Phone / WhatsApp:</b> +91 84630 65317
          </p>
          <p>
            <b>Email:</b> info@eduskillvision.com
          </p>
          <p>
            <b>Head office:</b> Flat 04, Near Sai Mandir, Gandhinagar,
            Ambikapur, Surguja (C.G.) 497001
          </p>
        </div>
      </div>
      <ContactForm />
    </main>
  );
}
