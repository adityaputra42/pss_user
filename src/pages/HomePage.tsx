import { useEffect, useState } from 'react';

import {
  Search,
  ArmchairIcon,
  CreditCard,
  Ticket,
  Sparkles,
  ShieldCheck,
  BadgeCheck,
} from 'lucide-react';

import type { Airport } from '../types/api';
import { airportsApi } from '../services/api-services';

import SearchForm from '../components/search/SearchForm';
import FadeIn from '../components/animations/FadeIn';
import StaggerContainer from '../components/animations/StagerContainer';
import StaggerItem from '../components/animations/StaggerItem';
import Skeleton from '../components/animations/Skeleton';

const HERO_IMAGE = '/hero.png';

const highlights = [
  { icon: BadgeCheck, label: 'No account needed' },
  { icon: ArmchairIcon, label: 'Real seat maps' },
  { icon: ShieldCheck, label: 'Secure payment' },
];

const steps = [
  {
    icon: Search,
    title: 'Search',
    desc: 'Compare fares across every fare class for your route and date.',
  },
  {
    icon: ArmchairIcon,
    title: 'Pick your seat',
    desc: 'See the real aircraft layout and choose where you sit.',
  },
  {
    icon: CreditCard,
    title: 'Pay',
    desc: 'Settle up by virtual account or QRIS -- no account required.',
  },
  {
    icon: Ticket,
    title: 'Get your e-ticket',
    desc: 'Your booking code and itinerary, ready right after payment.',
  },
];

const HomePage: React.FC = () => {
  const [airports, setAirports] = useState<Airport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    airportsApi
      .getAirports()
      .then((r) => setAirports(r.Items))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div>
      {/* ================= HERO ================= */}
   <section className="relative min-h-155 md:min-h-180 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt="Airplane wing above the clouds at golden hour"
            className="h-full w-full object-cover"
          />

          {/* Kiri -> kanan: bikin teks terbaca, pesawat di kanan tetap terang */}
          <div className="absolute inset-0 bg-linear-to-r from-blue-950/75 via-blue-900/35 to-transparent" />

          {/* Bawah: menyatu ke background halaman, tempat form menimpa */}
          <div className="absolute inset-0 bg-linear-to-b from-ink/10 via-transparent via-60% to-bg" />
        </div>

        {/* Content: lebar sama dengan navbar & search form (max-w-6xl) */}
    <div className="relative z-10 mx-auto flex min-h-155 md:min-h-180 max-w-6xl items-center px-5 md:px-8 pt-32 md:pt-36 pb-40 md:pb-52">
          <FadeIn duration={0.5}>
            <div className="mx-auto max-w-xl text-center lg:mx-0 lg:text-left">
              {/* Badge */}
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
                <Sparkles className="h-4 w-4 fill-yellow-300 text-yellow-300" />
                <span>Your Journey Starts Here</span>
              </div>

              {/* Headline */}
              <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight text-white drop-shadow-lg sm:text-5xl md:text-6xl lg:text-7xl">
                Fly further.
                <br />
                <span className="text-secondary">Travel smarter.</span>
              </h1>

              {/* Description */}
              <p className="mt-6 max-w-lg text-base leading-relaxed text-white/90 drop-shadow md:text-lg mx-auto lg:mx-0">
                Find the right flight, choose your seat, and book your journey
                with ease. Everything you need for a smoother trip, all in one
                place.
              </p>

              {/* Highlights */}
              <ul className="mt-8 flex flex-wrap justify-center gap-x-6 gap-y-3 lg:justify-start">
                {highlights.map(({ icon: Icon, label }) => (
                  <li
                    key={label}
                    className="flex items-center gap-2.5 text-sm font-medium text-white/90"
                  >
                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-white/25 bg-white/15 backdrop-blur-sm">
                      <Icon className="h-4 w-4 text-primary" />
                    </span>
                    {label}
                  </li>
                ))}
              </ul>
            </div>
          </FadeIn>
        </div>
      </section>

      {/* ================= SEARCH ================= */}
      <section
        id="search"
        className="relative z-20 mx-auto -mt-24 max-w-6xl scroll-mt-24 px-5 md:-mt-32 md:px-8"
      >
        {loading ? (
          <Skeleton className="h-40 w-full rounded-2xl" />
        ) : airports.length === 0 ? (
          <div className="card p-10 text-center text-sm text-muted">
            Couldn't load the airport list. Check your connection and refresh.
          </div>
        ) : (
          <SearchForm airports={airports} />
        )}
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section
        id="how-it-works"
        className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24 md:px-8"
      >
        <div className="mx-auto mb-14 max-w-2xl text-center">
          <span className="inline-block rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary">
            How it works
          </span>

          <h2 className="mt-4 font-display text-3xl font-bold tracking-tight md:text-4xl">
            How booking works
          </h2>

          <p className="mt-3 text-muted">
            Four steps, in order -- no detours through a login screen.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StaggerContainer className="contents">
            {steps.map((s, i) => (
              <StaggerItem key={s.title}>
                <div className="card h-full p-6 transition-all duration-200 hover:-translate-y-1 hover:shadow-lg">
                  <div className="mb-6 flex items-center justify-between">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary text-white">
                      <s.icon className="h-5 w-5" />
                    </span>

                    <span className="font-display text-3xl font-bold text-slate-200">
                      0{i + 1}
                    </span>
                  </div>

                  <h3 className="mb-1.5 text-base font-semibold">
                    {s.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-muted">
                    {s.desc}
                  </p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
