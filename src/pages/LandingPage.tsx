import { Link } from 'react-router-dom';
import { Disc3 } from 'lucide-react';

export function LandingPage() {
  return (
    <div className="min-h-dvh bg-paper text-ink">
      {/* Bare minimal top line */}
      <header className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between border-b border-line/70">
        <Link to="/" className="text-[16px] font-medium tracking-[-0.015em] text-ink lowercase">
          between
        </Link>
        <div className="flex items-center gap-6 text-sm">
          <Link to="/app/demo" className="text-ink-muted hover:text-ink transition-colors">
            sample room
          </Link>
          <Link to="/login" className="text-ink-muted hover:text-ink transition-colors">
            sign in
          </Link>
          <Link
            to="/signup"
            className="text-ink underline underline-offset-4 decoration-line-strong hover:decoration-ink transition-colors"
          >
            open a room
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-5 sm:px-8">
        {/* Asymmetric opening — honest, left-aligned, one real film photograph */}
        <section className="py-14 sm:py-24 grid lg:grid-cols-12 gap-12 lg:gap-10 items-start">
          <div className="lg:col-span-6 space-y-6 lg:pt-8 animate-settle">
            <h1 className="editorial-heading text-[44px] sm:text-[58px] lg:text-[64px] text-ink lowercase">
              between.
            </h1>

            <p className="font-serif italic text-[24px] sm:text-[26px] leading-[1.3] text-ink-soft max-w-[34ch]">
              the transparent layer between two souls far apart.
            </p>

            <p className="text-[16px] leading-[1.7] text-ink-soft max-w-[44ch]">
              A private room on the web for two people who live in different places. Somewhere to
              leave a photo of the sky, see what they are playing on Spotify right now, and save
              small ordinary things before they disappear in a chat thread.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link to="/signup" className="btn-warm">
                Create a room for two
              </Link>
              <Link
                to="/app/demo"
                className="text-sm text-ink-soft underline underline-offset-4 decoration-line-strong hover:text-ink hover:decoration-ink transition-colors"
              >
                Look inside a sample room
              </Link>
            </div>

            <p className="text-xs text-ink-faint pt-2">
              Only two people per room. No public feed, no streaks, no notifications guilt.
            </p>
          </div>

          {/* Single taped film photograph + quiet typed caption */}
          <figure className="lg:col-span-6 lg:pl-6">
            <div className="photo-print tape-strip rotate-[0.8deg]">
              <img
                src="/images/sky-window.jpg"
                alt="Late afternoon pastel clouds outside an apartment window"
                className="w-full aspect-[4/3] object-cover"
              />
              <figcaption className="mt-3 px-1 flex items-baseline justify-between gap-4 text-[13px]">
                <span className="text-ink">
                  &ldquo;looked up and realized you have this sky in five hours.&rdquo;
                </span>
                <span className="text-ink-faint shrink-0 font-mono text-[11px]">17:42</span>
              </figcaption>
            </div>
          </figure>
        </section>

        {/* Quiet problem note directly on paper */}
        <section className="border-t border-line py-16 sm:py-24 grid md:grid-cols-12 gap-8">
          <div className="md:col-span-4">
            <h2 className="text-sm text-ink-muted">Why this exists</h2>
          </div>
          <div className="md:col-span-7 space-y-5 text-[16px] leading-[1.8] text-ink-soft">
            <p className="font-serif text-[32px] sm:text-[36px] leading-[1.18] text-ink">
              You can talk all day and still miss the small things.
            </p>
            <p>
              Chat apps are good for planning dinner and asking if someone got home. They are bad
              at holding the quiet stuff — the bad tea, the dog asleep outside the bookshop, the
              album they replayed twice while washing dishes.
            </p>
            <p>
              When you live apart, those tiny details are what make someone feel close. between
              gives them a place to stay without asking for an immediate reply.
            </p>
          </div>
        </section>

        {/* Inside the room — plain flat editorial rows with real photos */}
        <section className="border-t border-line py-16 sm:py-24 space-y-20">
          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 space-y-3">
              <h3 className="font-serif text-[30px] text-ink leading-tight">
                What they are listening to
              </h3>
              <p className="text-sm leading-[1.75] text-ink-soft">
                Connect Spotify once and your room quietly shows the song your partner is playing
                right now, or the last one they listened to before going to sleep.
              </p>
            </div>
            <div className="md:col-span-8 md:pl-8">
              <div className="border-y border-line py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 bg-paper-soft border border-line flex items-center justify-center text-rust">
                    <Disc3 className="w-5 h-5 stroke-[1.35]" />
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">
                      sam is listening now <span className="text-rust ml-1">•</span>
                    </p>
                    <p className="text-[15px] text-ink mt-0.5">
                      <span className="font-medium">Apocalypse</span>
                      <span className="text-ink-soft"> — Cigarettes After Sex</span>
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-ink-faint hidden sm:inline">
                  brooklyn · 21:08
                </span>
              </div>
              <div className="border-b border-line py-4 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 bg-paper-soft border border-line flex items-center justify-center text-ink-muted">
                    <Disc3 className="w-5 h-5 stroke-[1.35]" />
                  </div>
                  <div>
                    <p className="text-xs text-ink-muted">alex last listened · 18m ago</p>
                    <p className="text-[15px] text-ink mt-0.5">
                      <span className="font-medium">Pink + White</span>
                      <span className="text-ink-soft"> — Frank Ocean</span>
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] text-ink-faint hidden sm:inline">
                  london · 02:08
                </span>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-5">
              <div className="photo-print -rotate-[0.8deg]">
                <img
                  src="/images/bookstore-corner.jpg"
                  alt="Small dog sleeping outside an old bookstore doorway"
                  loading="lazy"
                  className="w-full aspect-[4/3] object-cover"
                />
                <figcaption className="mt-2.5 px-1 text-[13px] text-ink">
                  saw him outside the bookshop on Elm.
                </figcaption>
              </div>
            </div>
            <div className="md:col-span-7 md:pl-8 md:pt-4 space-y-8">
              <div className="space-y-2">
                <h3 className="font-serif text-[30px] text-ink leading-tight">
                  Same moment, opened together
                </h3>
                <p className="text-sm leading-[1.75] text-ink-soft max-w-md">
                  You both get the same prompt. Neither answer shows up until both of you have
                  written one. Once sealed, open them side by side and save the pair to your diary.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-6 pt-4 border-t border-line text-sm">
                <div>
                  <p className="text-xs text-ink-faint mb-1">Alex</p>
                  <p className="text-ink leading-relaxed">
                    Sitting by the window splitting warm bread and ignoring our phones.
                  </p>
                </div>
                <div>
                  <p className="text-xs text-ink-faint mb-1">Sam</p>
                  <p className="text-ink leading-relaxed">
                    Walking somewhere slowly just so I can steal your coat.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-6 space-y-3 md:pt-6">
              <h3 className="font-serif text-[30px] text-ink leading-tight">
                Letters for later, and a shelf of small keepsakes
              </h3>
              <p className="text-sm leading-[1.75] text-ink-soft max-w-md">
                Write something now that stays locked until a birthday or a rainy Sunday. Save
                ordinary notes into a chronological diary. Keep a small shelf of things that only
                make sense to the two of you.
              </p>
            </div>
            <div className="md:col-span-6">
              <div className="photo-print">
                <img
                  src="/images/two-mugs.jpg"
                  alt="Two mismatched ceramic mugs on a wooden windowsill"
                  loading="lazy"
                  className="w-full aspect-[4/3] object-cover"
                />
                <figcaption className="mt-2.5 px-1 text-[13px] text-ink">
                  keeping the second mug until December.
                </figcaption>
              </div>
            </div>
          </div>
        </section>

        {/* Simple closing invitation */}
        <section className="border-t border-line py-20 sm:py-28 grid md:grid-cols-12 gap-8 items-end">
          <div className="md:col-span-8 space-y-4">
            <h2 className="editorial-heading text-[40px] sm:text-[52px] text-ink">
              Make a quiet room for the two of you.
            </h2>
            <p className="text-sm text-ink-soft max-w-md leading-relaxed">
              Sign up, share one private invite link, and you will both walk into that exact room
              every time you come back.
            </p>
          </div>
          <div className="md:col-span-4 flex flex-wrap md:justify-end gap-3">
            <Link to="/signup" className="btn-warm">
              Open a room
            </Link>
            <Link to="/app/demo" className="btn-soft">
              Try sample room
            </Link>
          </div>
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-5 sm:px-8 py-8 border-t border-line flex flex-wrap items-center justify-between gap-4 text-xs text-ink-faint">
        <span>between — the transparent layer between two souls far apart.</span>
        <div className="flex items-center gap-5">
          <Link to="/app/demo" className="hover:text-ink transition-colors">
            sample room
          </Link>
          <Link to="/login" className="hover:text-ink transition-colors">
            sign in
          </Link>
          <Link to="/signup" className="hover:text-ink transition-colors">
            sign up
          </Link>
        </div>
      </footer>
    </div>
  );
}
