import Link from "next/link";

export function Footer() {
  return (
    <footer className="mt-24 bg-navy-950 text-white/80">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 md:grid-cols-4">
        <div>
          <p className="font-display text-lg font-bold text-white">
            Edu<span className="text-gold-300">Skill</span>Vision
          </p>
          <p className="mt-3 text-sm leading-6">
            An unit of EduSkillVision Education Pvt. Ltd.
            <br />
            Flat 04, Near Sai Mandir, Gandhinagar,
            <br />
            Ambikapur, Surguja, Chhattisgarh 497001
          </p>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Quick links</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/franchise/apply" className="hover:text-gold-300">
                Franchise application
              </Link>
            </li>
            <li>
              <Link href="/franchise/status" className="hover:text-gold-300">
                Application status
              </Link>
            </li>
            <li>
              <Link href="/verify" className="hover:text-gold-300">
                Certificate verification
              </Link>
            </li>
            <li>
              <Link href="/accreditations" className="hover:text-gold-300">
                Registrations &amp; accreditations
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Course categories</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/courses?cat=COMPUTER" className="hover:text-gold-300">
                Computer &amp; IT
              </Link>
            </li>
            <li>
              <Link href="/courses?cat=BEAUTY" className="hover:text-gold-300">
                Beauty &amp; salon
              </Link>
            </li>
            <li>
              <Link href="/courses?cat=TRADE" className="hover:text-gold-300">
                Plumbing, Tailoring, Electrician
              </Link>
            </li>
            <li>
              <Link href="/courses?cat=BAKING" className="hover:text-gold-300">
                Cake making &amp; baking
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <p className="text-sm font-semibold text-white">Contact</p>
          <ul className="mt-3 space-y-2 text-sm">
            <li>+91 84630 65317</li>
            <li>info@eduskillvision.com</li>
            <li>eduskillvision.com</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 text-center text-xs text-white/60">
        {new Date().getFullYear()} EduSkillVision Education Pvt. Ltd. ISO 9001:2015
        certified. MSME registered
      </div>
    </footer>
  );
}
