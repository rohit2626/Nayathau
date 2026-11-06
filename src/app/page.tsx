
const categories = [
  {
    number: "01",
    icon: "⌂",
    title: "Places to Stay",
    description: "Find rooms, hostels, apartments and comfortable places to live.",
    link: "Explore places",
  },
  {
    number: "02",
    icon: "▤",
    title: "Education",
    description: "Discover colleges, schools, institutes and learning centres.",
    link: "Explore education",
  },
  {
    number: "03",
    icon: "♨",
    title: "Food & Dining",
    description: "Explore restaurants, cafes and food places around you.",
    link: "Explore food",
  },
  {
    number: "04",
    icon: "✧",
    title: "Local Services",
    description: "Connect with useful services and trusted local providers.",
    link: "Explore services",
  },
  {
    number: "05",
    icon: "▱",
    title: "Tuition & Tutors",
    description: "Find tutors, tuition centres and learning opportunities.",
    link: "Find tutors",
  },
  {
    number: "06",
    icon: "↗",
    title: "Jobs & Careers",
    description: "Discover jobs, internships and new career opportunities.",
    link: "Explore jobs",
  },
];

const steps = [
  {
    number: "01",
    title: "Search",
    description: "Tell us what you need and discover relevant places nearby.",
  },
  {
    number: "02",
    title: "Explore",
    description: "Compare your options and find what works best for you.",
  },
  {
    number: "03",
    title: "Connect",
    description: "Get in touch with local businesses and service providers.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-white text-[#111111]">
      {/* Announcement */}
      <div className="bg-[#111111] px-4 py-2.5 text-center text-xs font-medium tracking-wide text-white sm:text-sm">
        Discover your next place. Make your next move easier.
        <span className="ml-2 text-[#1877F2]">→</span>
      </div>

      {/* Navigation */}
      <header className="sticky top-0 z-50 border-b border-gray-100 bg-white/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
          <a href="#" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-xl font-black text-white">
              N
            </div>
            <span className="text-xl font-black tracking-tight text-[#111111]">
              naya<span className="text-[#1877F2]">.</span>thau
            </span>
          </a>

          <nav className="hidden items-center gap-8 text-sm font-semibold text-gray-600 md:flex">
            <a href="#explore" className="transition hover:text-[#1877F2]">Explore</a>
            <a href="#how-it-works" className="transition hover:text-[#1877F2]">How it works</a>
            <a href="#about" className="transition hover:text-[#1877F2]">About</a>
            <a href="#contact" className="transition hover:text-[#1877F2]">Contact</a>
          </nav>

          <a
            href="#explore"
            className="rounded-lg bg-[#1877F2] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#1666D1]"
          >
            Get started <span className="ml-1">↗</span>
          </a>
        </div>
      </header>

      {/* Hero */}
      <section className="bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 py-20 lg:grid-cols-2 lg:px-8 lg:py-28">
          <div>
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-blue-100 px-4 py-2 text-xs font-bold text-[#1877F2]">
              <span className="h-2 w-2 rounded-full bg-[#1877F2]" />
              YOUR LOCAL DISCOVERY PLATFORM
            </div>

            <h1 className="max-w-2xl text-5xl font-black leading-[1.08] tracking-[-2px] text-[#111111] sm:text-6xl lg:text-[68px]">
              Find your place.
              <br />
              <span className="text-[#1877F2]">Start your</span>
              <br />
              next chapter.
            </h1>

            <p className="mt-7 max-w-xl text-base leading-8 text-gray-500 sm:text-lg">
              Everything you need when moving to a new place. Discover
              accommodation, education, food, local services and opportunities
              through one simple platform.
            </p>

            <div className="mt-9 flex flex-wrap gap-4">
              <a
                href="#explore"
                className="rounded-lg bg-[#1877F2] px-7 py-4 text-sm font-bold text-white shadow-lg shadow-blue-500/15 transition hover:-translate-y-1 hover:bg-[#1666D1]"
              >
                Explore Naya Thau <span className="ml-3">→</span>
              </a>
              <a
                href="#how-it-works"
                className="rounded-lg border border-gray-200 px-7 py-4 text-sm font-bold text-[#111111] transition hover:border-[#1877F2] hover:text-[#1877F2]"
              >
                How it works
              </a>
            </div>

            <div className="mt-12 flex flex-wrap gap-8 border-t border-gray-100 pt-7">
              <div>
                <p className="text-sm font-extrabold text-[#111111]">One platform</p>
                <p className="mt-1 text-xs text-gray-400">Multiple possibilities</p>
              </div>
              <div className="h-9 w-px bg-gray-200" />
              <div>
                <p className="text-sm font-extrabold text-[#111111]">Local discovery</p>
                <p className="mt-1 text-xs text-gray-400">Everything closer</p>
              </div>
            </div>
          </div>

          {/* Hero search card */}
          <div className="relative mx-auto w-full max-w-[530px]">
            <div className="absolute -right-5 -top-5 h-40 w-40 rounded-full bg-blue-100 blur-3xl" />

            <div className="relative rounded-3xl border border-gray-100 bg-white p-5 shadow-2xl shadow-gray-200/70 sm:p-8">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[2px] text-[#1877F2]">
                    Discover something new
                  </p>
                  <h2 className="mt-2 text-2xl font-black text-[#111111]">
                    Where to next?
                  </h2>
                </div>
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#1877F2] text-2xl text-white">
                  ⌕
                </div>
              </div>

              <div className="mt-8 rounded-xl border border-gray-200 p-4">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  What are you looking for?
                </label>
                <div className="mt-3 flex items-center gap-3">
                  <span className="text-xl text-[#1877F2]">⌕</span>
                  <span className="text-sm text-gray-400">
                    Rooms, colleges, restaurants...
                  </span>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-gray-200 p-4">
                <label className="text-xs font-bold uppercase tracking-wider text-gray-500">
                  Preferred location
                </label>
                <div className="mt-3 flex items-center gap-3">
                  <span className="text-xl text-[#1877F2]">⌖</span>
                  <span className="text-sm text-gray-400">
                    Enter city or location
                  </span>
                </div>
              </div>

              <a
                href="#explore"
                className="mt-5 flex w-full items-center justify-center rounded-xl bg-[#1877F2] px-5 py-4 text-sm font-bold text-white transition hover:bg-[#1666D1]"
              >
                Search places <span className="ml-2">→</span>
              </a>

              <div className="mt-7 border-t border-gray-100 pt-6">
                <p className="mb-4 text-xs font-bold uppercase tracking-wider text-gray-400">
                  Popular categories
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ["⌂", "Accommodation"],
                    ["▤", "Education"],
                    ["♨", "Food & Dining"],
                    ["✧", "Services"],
                  ].map(([icon, name]) => (
                    <a
                      key={name}
                      href="#explore"
                      className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 text-sm font-semibold text-gray-700 transition hover:bg-blue-50 hover:text-[#1877F2]"
                    >
                      <span className="text-lg text-[#1877F2]">{icon}</span>
                      {name}
                    </a>
                  ))}
                </div>
              </div>
            </div>

            <div className="absolute -bottom-5 -left-5 hidden rounded-xl border border-gray-100 bg-white px-5 py-4 shadow-xl sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1877F2] text-sm text-white">
                  ✓
                </div>
                <div>
                  <p className="text-sm font-bold text-[#111111]">Your journey starts here</p>
                  <p className="text-xs text-gray-400">Explore more possibilities</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section id="explore" className="bg-[#F8F9FA] px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-[3px] text-[#1877F2]">
                Explore Naya Thau
              </p>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
                Discover what you need.
                <br className="hidden sm:block" /> Find what matters.
              </h2>
            </div>
            <p className="max-w-md text-sm leading-7 text-gray-500">
              Explore useful places and services in your new neighbourhood.
              Make your next move easier with everything in one place.
            </p>
          </div>

          <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((item) => (
              <a
                key={item.number}
                href="#contact"
                className="group rounded-2xl border border-gray-200 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-[#1877F2] hover:shadow-xl hover:shadow-blue-900/5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-2xl text-[#1877F2] transition group-hover:bg-[#1877F2] group-hover:text-white">
                    {item.icon}
                  </div>
                  <span className="text-xs font-bold tracking-widest text-gray-300">
                    {item.number}
                  </span>
                </div>

                <h3 className="mt-7 text-xl font-extrabold text-[#111111] group-hover:text-[#1877F2]">
                  {item.title}
                </h3>
                <p className="mt-3 min-h-[52px] text-sm leading-7 text-gray-500">
                  {item.description}
                </p>

                <div className="mt-7 flex items-center justify-between border-t border-gray-100 pt-5">
                  <span className="text-xs font-bold text-gray-500">{item.link}</span>
                  <span className="text-lg text-[#1877F2] transition group-hover:translate-x-1">
                    →
                  </span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* About */}
      <section id="about" className="bg-white px-5 py-24 lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-14 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-[#1877F2]">
              About Naya Thau
            </p>
            <h2 className="mt-4 text-3xl font-black leading-tight tracking-tight text-[#111111] sm:text-5xl">
              A new city should feel like home.
            </h2>
            <p className="mt-6 max-w-lg text-base leading-8 text-gray-500">
              Starting life in a new city can be confusing. Finding a room,
              choosing a college, discovering local food and connecting with
              services takes time. Naya Thau aims to make this journey simpler
              through one easy-to-use platform.
            </p>
            <a href="#how-it-works" className="mt-8 inline-flex items-center gap-3 font-bold text-[#1877F2] transition hover:gap-5">
              Learn how it works <span>→</span>
            </a>
          </div>

          <div className="rounded-3xl bg-[#111111] p-8 text-white sm:p-12">
            <p className="text-xs font-bold uppercase tracking-[3px] text-[#1877F2]">
              Our vision
            </p>
            <h3 className="mt-6 text-3xl font-black leading-snug sm:text-4xl">
              Less searching.
              <br />
              More discovering.
            </h3>
            <p className="mt-6 text-sm leading-8 text-gray-400">
              A single destination for discovering local places, useful
              services and new opportunities — designed to make settling
              somewhere new a little easier.
            </p>
            <div className="mt-10 border-t border-white/10 pt-6">
              <span className="text-sm font-bold text-white">naya.thau</span>
              <span className="float-right text-xs text-gray-500">Discover. Connect. Begin.</span>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="bg-[#F8F9FA] px-5 py-24 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-extrabold uppercase tracking-[3px] text-[#1877F2]">
              Simple by design
            </p>
            <h2 className="mt-4 text-3xl font-black tracking-tight text-[#111111] sm:text-4xl">
              How Naya Thau works
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-gray-500">
              Three simple steps to discover and connect with the things you need.
            </p>
          </div>

          <div className="mt-14 grid gap-10 md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.number} className="text-center">
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1877F2] text-lg font-black text-white">
                  {step.number}
                </div>
                <h3 className="mt-6 text-lg font-extrabold text-[#111111]">{step.title}</h3>
                <p className="mx-auto mt-3 max-w-xs text-sm leading-7 text-gray-500">
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-white px-5 py-20 lg:px-8">
        <div className="mx-auto max-w-7xl rounded-3xl bg-[#111111] px-7 py-16 text-center sm:px-12 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[3px] text-[#1877F2]">
            Your next chapter starts here
          </p>
          <h2 className="mx-auto mt-5 max-w-3xl text-3xl font-black leading-tight text-white sm:text-5xl">
            Ready to discover your new place?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-sm leading-7 text-gray-400">
            Find places, explore opportunities and make your next move with confidence.
          </p>
          <a href="#explore" className="mt-9 inline-flex items-center rounded-lg bg-[#1877F2] px-8 py-4 text-sm font-bold text-white transition hover:bg-[#1666D1]">
            Start exploring <span className="ml-3">→</span>
          </a>
        </div>
      </section>

      {/* Footer */}
      <footer id="contact" className="bg-[#111111] px-5 pt-16 text-white lg:px-8">
        <div className="mx-auto grid max-w-7xl gap-12 pb-14 sm:grid-cols-2 lg:grid-cols-4">
          <div className="sm:col-span-2">
            <a href="#" className="inline-flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#1877F2] text-xl font-black text-white">
                N
              </div>
              <span className="text-xl font-extrabold tracking-tight">
                naya<span className="text-[#1877F2]">.</span>thau
              </span>
            </a>
            <p className="mt-5 max-w-sm text-sm leading-7 text-gray-400">
              A better way to discover places, people and opportunities.
              Helping you feel at home, wherever life takes you.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-white">Explore</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-gray-400">
              <a href="#explore" className="transition hover:text-[#1877F2]">Accommodation</a>
              <a href="#explore" className="transition hover:text-[#1877F2]">Education</a>
              <a href="#explore" className="transition hover:text-[#1877F2]">Food & Dining</a>
              <a href="#explore" className="transition hover:text-[#1877F2]">Local Services</a>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-extrabold text-white">Company</h3>
            <div className="mt-5 flex flex-col gap-3 text-sm text-gray-400">
              <a href="#about" className="transition hover:text-[#1877F2]">About us</a>
              <a href="#how-it-works" className="transition hover:text-[#1877F2]">How it works</a>
              <a href="#contact" className="transition hover:text-[#1877F2]">Contact</a>
            </div>
          </div>
        </div>

        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-3 border-t border-white/10 py-7 text-xs text-gray-500 sm:flex-row">
          <p>© 2026 Naya Thau. All rights reserved.</p>
          <p>Built for better local discovery.</p>
        </div>
      </footer>
    </main>
  );
}
