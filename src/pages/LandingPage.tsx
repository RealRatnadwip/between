import { Link } from 'react-router-dom';
import { ArrowRight, Lock, Music2, Sparkles, Clock } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';
import { KeepsakeIllustration } from '@/components/KeepsakeIllustration';

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* Quiet sticky top bar */}
      <header className="sticky top-0 z-40 bg-paper/88 backdrop-blur-md border-b border-line/70 pt-safe">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandMark />
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm text-ink-soft" aria-label="Primary">
            <a href="#problem" className="hover:text-ink transition-colors">
              the gap
            </a>
            <a href="#idea" className="hover:text-ink transition-colors">
              the space
            </a>
            <a href="#features" className="hover:text-ink transition-colors">
              inside
            </a>
            <a href="#privacy" className="hover:text-ink transition-colors">
              privacy
            </a>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="hidden sm:inline-flex text-sm text-ink-soft hover:text-ink transition-colors px-2 py-1"
            >
              sign in
            </Link>
            <Link
              to="/app/demo"
              className="inline-flex items-center gap-1.5 text-sm font-medium bg-ink text-paper px-4 py-2 hover:bg-terracotta transition-colors whitespace-nowrap"
            >
              <span>enter between</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 1. Editorial Hero — Two separate lives meeting in a quiet translucent space */}
        <section className="relative max-w-6xl mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            <div className="lg:col-span-6 animate-settle">
              <p className="stamp-label mb-5 flex items-center gap-2.5">
                <span className="inline-block w-5 h-px bg-terracotta/70" aria-hidden="true" />
                a private space for two
              </p>
              <h1 className="editorial-heading text-[48px] sm:text-[64px] lg:text-[72px] text-ink lowercase">
                two lives.
                <br />
                one little <span className="italic text-terracotta">universe.</span>
              </h1>
              <p className="mt-6 text-[17px] sm:text-[18px] leading-[1.6] text-ink-soft max-w-lg">
                somewhere between your day and theirs, there&apos;s a little space that belongs to
                both of you.
              </p>
              <p className="mt-3 text-[15px] leading-[1.65] text-ink-muted max-w-md">
                between is a quiet, private digital place for couples who cannot always be in the
                same room — built for ordinary moments, not constant messaging.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/app/demo"
                  className="inline-flex items-center gap-2 bg-ink text-paper px-6 py-3 text-sm font-medium hover:bg-terracotta transition-colors"
                >
                  <span>enter between</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <a
                  href="#idea"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm text-ink-soft border border-line-strong bg-paper-warm/70 hover:bg-paper-warm hover:text-ink transition-colors"
                >
                  discover the idea
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-muted">
                <Link to="/app/demo" className="underline underline-offset-4 decoration-line-strong hover:text-terracotta transition-colors">
                  open sample demo (no signup)
                </Link>
                <Link to="/signup" className="hover:text-ink transition-colors">
                  create your own space →
                </Link>
              </div>
            </div>

            {/* Layered transparent-paper composition: two separate lives + shared middle */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-[540px] pt-6 pb-8 sm:px-4">
                {/* Delicate background frame suggesting the shared transparent space */}
                <div
                  className="hidden sm:block absolute inset-x-10 inset-y-0 border border-dashed border-line-strong/80 bg-paper-warm/45"
                  aria-hidden="true"
                />

                {/* Left sheet: Life A (morning tea) */}
                <div className="relative z-10 w-[78%] sm:w-[68%] photo-print tape-strip -rotate-[2.1deg] hover:rotate-0 transition-transform duration-500">
                  <div className="aspect-[4/3] overflow-hidden bg-paper-soft border border-line/60">
                    <img
                      src="/images/tea-window.svg"
                      alt="Teacup and notebook in quiet morning light"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                    <p className="font-serif text-[18px] text-ink leading-tight">
                      the tea was terrible today
                    </p>
                    <span className="stamp-label text-[10px] shrink-0">09:15 · london</span>
                  </div>
                </div>

                {/* Right sheet: Life B (train sky) */}
                <div className="relative z-20 w-[76%] sm:w-[66%] ml-auto -mt-14 sm:-mt-20 photo-print rotate-[1.8deg] hover:rotate-0 transition-transform duration-500">
                  <div className="aspect-[4/3] overflow-hidden bg-paper-soft border border-line/60">
                    <img
                      src="/images/sky-window.svg"
                      alt="Late afternoon sky through a train window"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-2.5 flex items-baseline justify-between gap-2 px-0.5">
                    <p className="font-serif text-[18px] text-ink leading-tight">
                      same pale sky from the train
                    </p>
                    <span className="stamp-label text-[10px] shrink-0">17:42 · nyc</span>
                  </div>
                </div>

                {/* Translucent overlapping slip right in the middle */}
                <div className="relative z-30 tracing-sheet -mt-10 mx-auto w-[88%] sm:w-[76%] p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="stamp-label text-terracotta">same moment · revealed</span>
                    <span className="stamp-label text-[10px]">tue</span>
                  </div>
                  <p className="font-serif text-[20px] leading-snug text-ink">
                    &ldquo;what reminded you of me today?&rdquo;
                  </p>
                  <div className="mt-3 pt-2.5 border-t border-line/70 grid grid-cols-2 gap-3 text-[12px] leading-relaxed text-ink-soft">
                    <p>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-sage mb-0.5">
                        alex
                      </span>
                      burnt toast smell &amp; your old coat.
                    </p>
                    <p>
                      <span className="block font-mono text-[10px] uppercase tracking-wider text-terracotta mb-0.5">
                        sam
                      </span>
                      a sleepy dog outside the bookstore.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 2. The Problem */}
        <section id="problem" className="border-t border-line bg-paper-warm/55">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
            <div className="grid md:grid-cols-12 gap-8 md:gap-12 items-start">
              <div className="md:col-span-5">
                <p className="stamp-label mb-3">01 · the gap</p>
                <h2 className="editorial-heading text-[38px] sm:text-[48px] text-ink lowercase">
                  you can talk all day and still miss the{' '}
                  <span className="italic text-terracotta">little things.</span>
                </h2>
              </div>
              <div className="md:col-span-7 space-y-5 text-[16px] leading-[1.75] text-ink-soft">
                <p>
                  messaging apps are built for speed. they ask you to reply, keep up, clear unread
                  badges, and turn a whole afternoon into a single line of text.
                </p>
                <p>
                  a photograph of the sky. a ridiculous thought on the bus. a song heard walking
                  past a kitchen window. none of those feel urgent enough to interrupt someone&apos;s
                  day — so they disappear.
                </p>
                <div className="pt-4 grid sm:grid-cols-2 gap-4">
                  <div className="p-4 border border-line bg-paper">
                    <p className="stamp-label mb-1.5">messaging apps</p>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      fast threads, read receipts, missed calls, and everything buried under
                      yesterday&apos;s groceries.
                    </p>
                  </div>
                  <div className="p-4 border border-terracotta/35 bg-terracotta-wash/45">
                    <p className="stamp-label text-terracotta mb-1.5">between</p>
                    <p className="text-sm text-ink leading-relaxed">
                      a calm place to leave pieces of your day — to be found slowly, kept together,
                      and never rushed.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 3. The Idea */}
        <section id="idea" className="border-t border-line">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-28">
            <div className="max-w-2xl">
              <p className="stamp-label mb-3">02 · the idea</p>
              <h2 className="editorial-heading text-[38px] sm:text-[50px] text-ink lowercase">
                presence over availability.
                <br />
                memories over <span className="italic text-sage">metrics.</span>
              </h2>
              <p className="mt-5 text-[16px] leading-[1.75] text-ink-soft">
                no streaks. no compatibility scores. no guilt-based reminders telling you that you
                forgot to check in. between stays quiet until one of you has something small worth
                leaving behind.
              </p>
            </div>

            <div className="mt-12 grid md:grid-cols-3 gap-6">
              {[
                {
                  num: 'i.',
                  title: 'leave a moment',
                  copy: 'drop a photo, a half-formed thought, or a song link whenever it crosses your mind.',
                },
                {
                  num: 'ii.',
                  title: 'meet in the same moment',
                  copy: 'answer the same quiet prompt apart. neither reply appears until both of you are ready.',
                },
                {
                  num: 'iii.',
                  title: 'keep what matters',
                  copy: 'turn ordinary afternoons into a shared timeline, sealed letters, and little keepsakes.',
                },
              ].map((step) => (
                <div key={step.num} className="pt-5 border-t border-line-strong/80">
                  <span className="font-serif italic text-xl text-terracotta">{step.num}</span>
                  <h3 className="mt-2 font-serif text-[26px] text-ink lowercase">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{step.copy}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. Product Pillars — Individual editorial compositions, not a uniform grid */}
        <section id="features" className="border-t border-line bg-paper-warm/45">
          <div className="max-w-6xl mx-auto px-5 sm:px-8 py-20 sm:py-28 space-y-20 sm:space-y-24">
            <div className="max-w-xl">
              <p className="stamp-label mb-3">03 · inside the space</p>
              <h2 className="editorial-heading text-[38px] sm:text-[50px] text-ink lowercase">
                six quiet ways to share a life.
              </h2>
            </div>

            {/* Feature A: Parallel Presence */}
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <p className="stamp-label text-terracotta mb-2">parallel presence</p>
                <h3 className="editorial-heading text-[32px] sm:text-[38px] text-ink lowercase">
                  shared moments, left like notes on the kitchen table.
                </h3>
                <p className="mt-4 text-[15px] leading-[1.7] text-ink-soft">
                  leave a photograph of the afternoon, a song from your walk home, or a small
                  sentence that says nothing urgent. your partner finds it whenever their day slows
                  down.
                </p>
              </div>
              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-5 items-start">
                <div className="photo-print -rotate-[1deg]">
                  <div className="aspect-[4/3] overflow-hidden border border-line/60 bg-paper-soft">
                    <img
                      src="/images/bookstore-corner.svg"
                      alt="Sleepy dog curled outside an old bookstore"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-2.5 text-sm text-ink leading-snug">
                    saw a little dog sleeping outside the bookstore. thought you&apos;d like him.
                  </p>
                </div>
                <div className="space-y-4 sm:mt-8">
                  <div className="bg-[#fbf7ef] border border-[#e3dac6] p-4 shadow-xs">
                    <span className="stamp-label text-[10px]">alex · 09:42</span>
                    <p className="mt-1.5 font-serif text-[21px] leading-snug text-ink">
                      the tea was terrible today but the weather was nice.
                    </p>
                  </div>
                  <div className="paper-card p-3.5 flex items-center gap-3">
                    <div className="w-9 h-9 border border-line bg-paper-soft flex items-center justify-center text-terracotta shrink-0">
                      <Music2 className="w-4 h-4 stroke-[1.5]" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink truncate">Slow Afternoon</p>
                      <p className="text-xs text-ink-muted truncate">
                        this sounds like an evening we&apos;d enjoy together.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature B: Same Moment */}
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1">
                <div className="tracing-sheet p-5 sm:p-7">
                  <div className="flex items-center justify-between gap-2 pb-4 border-b border-line/80">
                    <span className="stamp-label text-terracotta inline-flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      same moment prompt
                    </span>
                    <span className="stamp-label">sealed until both answer</span>
                  </div>
                  <p className="mt-5 font-serif text-[28px] sm:text-[32px] leading-tight text-ink">
                    &ldquo;what did the sky look like where you were today?&rdquo;
                  </p>
                  <div className="mt-6 grid sm:grid-cols-2 gap-4">
                    <div className="p-4 border border-dashed border-sage/50 bg-sage-wash/45">
                      <span className="stamp-label text-sage">alex · sealed</span>
                      <p className="mt-2 text-sm text-ink-muted italic">
                        waiting to be revealed together...
                      </p>
                    </div>
                    <div className="p-4 border border-dashed border-terracotta/45 bg-terracotta-wash/40">
                      <span className="stamp-label text-terracotta">sam · sealed</span>
                      <p className="mt-2 text-sm text-ink-muted italic">
                        hidden until both answers are in.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="lg:col-span-5 order-1 lg:order-2">
                <p className="stamp-label text-sage mb-2">same moment</p>
                <h3 className="editorial-heading text-[32px] sm:text-[38px] text-ink lowercase">
                  answer apart. reveal together.
                </h3>
                <p className="mt-4 text-[15px] leading-[1.7] text-ink-soft">
                  both of you receive the same quiet question. neither answer can be read — even by
                  the server — until both are sealed. then open them side by side and save the
                  pairing to your timeline.
                </p>
                <Link
                  to="/app/demo/same-moment"
                  className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline underline-offset-4"
                >
                  try same moment in the demo
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Feature C: Time Capsules & Memory Lane */}
            <div className="grid md:grid-cols-2 gap-6 lg:gap-8">
              <div className="paper-card p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="stamp-label text-terracotta">time capsules</span>
                    <Clock className="w-4 h-4 text-ink-muted stroke-[1.5]" />
                  </div>
                  <h3 className="editorial-heading text-[30px] text-ink lowercase">
                    open when the time feels right.
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.7] text-ink-soft">
                    seal a letter for a rainy Sunday, a birthday, or the next morning after a hard
                    week. the server keeps the contents locked until the chosen date arrives.
                  </p>
                </div>
                <div className="mt-7 p-4 border border-dashed border-line-strong bg-paper-soft/70 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-serif text-[20px] text-ink">open on our next rainy Sunday</p>
                    <p className="stamp-label mt-0.5">sealed by sam · 12 days left</p>
                  </div>
                  <Lock className="w-4 h-4 text-terracotta shrink-0 stroke-[1.5]" />
                </div>
              </div>

              <div className="paper-card p-6 sm:p-8 flex flex-col justify-between">
                <div>
                  <span className="stamp-label text-sage">memory lane</span>
                  <h3 className="mt-4 editorial-heading text-[30px] text-ink lowercase">
                    a quiet diary of ordinary days.
                  </h3>
                  <p className="mt-3 text-[15px] leading-[1.7] text-ink-soft">
                    save any shared moment or revealed Same Moment pair into your chronological
                    archive — organized gently by date and type, never cluttered with chatter.
                  </p>
                </div>
                <div className="mt-7 space-y-2.5 border-l border-line-strong pl-4">
                  <div className="text-sm">
                    <span className="stamp-label block">3 days ago · same moment</span>
                    <p className="text-ink mt-0.5">splitting sourdough by the open window</p>
                  </div>
                  <div className="text-sm">
                    <span className="stamp-label block">last week · moment</span>
                    <p className="text-ink mt-0.5">train window dusk between two cities</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Feature D: Our Little World + Little Things */}
            <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              <div className="lg:col-span-5">
                <p className="stamp-label text-terracotta mb-2">our little world &amp; little things</p>
                <h3 className="editorial-heading text-[32px] sm:text-[38px] text-ink lowercase">
                  a shelf of keepsakes that belong only to you.
                </h3>
                <p className="mt-4 text-[15px] leading-[1.7] text-ink-soft">
                  collect small objects representing inside jokes, favorite songs, postcards, and
                  saved memories — alongside simple handwritten notes for days when a tiny gesture
                  says enough.
                </p>
              </div>
              <div className="lg:col-span-7">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                  {[
                    { key: 'mug' as const, label: 'morning mugs' },
                    { key: 'postcard' as const, label: 'train postcard' },
                    { key: 'record' as const, label: 'rainy vinyl' },
                    { key: 'book' as const, label: 'bookstore corner' },
                  ].map((item) => (
                    <div
                      key={item.key}
                      className="paper-card p-4 flex flex-col items-center text-center gap-2.5 hover:-translate-y-0.5 transition-transform"
                    >
                      <KeepsakeIllustration objectKey={item.key} className="w-14 h-14" />
                      <span className="font-serif text-[17px] text-ink leading-tight">
                        {item.label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-4 photo-print">
                  <div className="aspect-[16/7] overflow-hidden bg-paper-soft border border-line/60">
                    <img
                      src="/images/two-mugs.svg"
                      alt="Two ceramic mugs and a folded postcard on a windowsill"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How it works */}
        <section className="border-t border-line">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
            <p className="stamp-label mb-3">04 · how it works</p>
            <h2 className="editorial-heading text-[36px] sm:text-[46px] text-ink lowercase max-w-xl">
              four quiet steps to your own space.
            </h2>

            <ol className="mt-10 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                ['01', 'create your space', 'sign up and name the little place you will share.'],
                ['02', 'invite your person', 'share your private invite code. capped strictly at two.'],
                ['03', 'leave little pieces', 'drop notes, sky photos, songs, and Same Moment answers.'],
                ['04', 'build a collection', 'keep your favorite moments as memories and keepsakes.'],
              ].map(([num, title, desc]) => (
                <li key={num} className="pt-4 border-t border-line">
                  <span className="stamp-label text-terracotta">{num}</span>
                  <h3 className="mt-2 font-serif text-[23px] text-ink lowercase">{title}</h3>
                  <p className="mt-1.5 text-sm text-ink-soft leading-relaxed">{desc}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* 6. Privacy */}
        <section id="privacy" className="border-t border-line bg-paper-soft/55">
          <div className="max-w-5xl mx-auto px-5 sm:px-8 py-20 sm:py-24">
            <div className="grid md:grid-cols-12 gap-8 items-start">
              <div className="md:col-span-5">
                <p className="stamp-label text-sage mb-3">05 · privacy by design</p>
                <h2 className="editorial-heading text-[36px] sm:text-[44px] text-ink lowercase">
                  a room with the door closed.
                </h2>
              </div>
              <div className="md:col-span-7 grid sm:grid-cols-2 gap-4">
                {[
                  {
                    title: 'strictly two members',
                    body: 'every space belongs to two people at most. no public feeds, follower counts, or discovery.',
                  },
                  {
                    title: 'server-enforced privacy',
                    body: 'membership checks run on the backend for every request. one couple can never read another couple’s data.',
                  },
                  {
                    title: 'no relationship scoring',
                    body: 'zero streaks, zero compatibility percentages, zero hidden profiling of your private notes.',
                  },
                  {
                    title: 'honest locks',
                    body: 'time capsules and unrevealed Same Moment replies are withheld by the server until eligible.',
                  },
                ].map((item) => (
                  <div key={item.title} className="p-4 border border-line bg-paper-warm/90">
                    <h3 className="text-sm font-medium text-ink">{item.title}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">{item.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 7. Closing CTA */}
        <section className="border-t border-line">
          <div className="max-w-4xl mx-auto px-5 sm:px-8 py-24 sm:py-32 text-center">
            <p className="stamp-label mb-4">two lives. one little universe.</p>
            <h2 className="editorial-heading text-[44px] sm:text-[62px] text-ink lowercase">
              distance, made a little <span className="italic text-terracotta">smaller.</span>
            </h2>
            <p className="mt-4 text-[16px] text-ink-soft max-w-md mx-auto leading-relaxed">
              step into the sample space for Alex &amp; Sam, or open a private room of your own.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <Link
                to="/app/demo"
                className="inline-flex items-center gap-2 bg-ink text-paper px-6 py-3 text-sm font-medium hover:bg-terracotta transition-colors"
              >
                <span>make a little space for us</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm border border-line-strong bg-paper-warm text-ink-soft hover:text-ink transition-colors"
              >
                create an account
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* 8. Restrained Footer */}
      <footer className="border-t border-line bg-paper-warm/60 pb-safe">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <BrandMark size={20} />
            <p className="mt-2 text-xs text-ink-muted max-w-xs leading-relaxed">
              a private digital space for two people who love each other across ordinary days.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-ink-soft">
            <Link to="/landing" className="hover:text-ink transition-colors">
              landing
            </Link>
            <Link to="/app/demo" className="hover:text-ink transition-colors">
              demo space
            </Link>
            <Link to="/login" className="hover:text-ink transition-colors">
              sign in
            </Link>
            <Link to="/signup" className="hover:text-ink transition-colors">
              sign up
            </Link>
            <span className="text-ink-faint">© {new Date().getFullYear()} between</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
