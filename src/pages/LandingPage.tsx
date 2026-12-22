import { Link } from 'react-router-dom';
import { ArrowRight, Music2 } from 'lucide-react';
import { BrandMark } from '@/components/BrandMark';

export function LandingPage() {
  return (
    <div className="min-h-dvh text-ink">
      {/* Quiet floating header */}
      <header className="sticky top-0 z-40 bg-paper/78 backdrop-blur-md border-b border-line/55 pt-safe">
        <div className="max-w-5xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <BrandMark />
          </Link>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/login"
              className="text-sm text-ink-soft hover:text-ink transition-colors px-3 py-1.5 rounded-full hover:bg-paper-soft/65"
            >
              sign in
            </Link>
            <Link to="/signup" className="btn-warm !py-2 !px-4 !text-[13px] whitespace-nowrap">
              <span>make a room</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero — Intimate opening, two separate windows sharing one quiet space */}
        <section className="max-w-5xl mx-auto px-5 sm:px-8 pt-12 pb-20 sm:pt-20 sm:pb-28">
          <div className="grid lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            <div className="lg:col-span-6 animate-settle space-y-6">
              <p className="font-serif italic text-[20px] text-terracotta">
                for two people in two different cities
              </p>
              <h1 className="editorial-heading text-[52px] sm:text-[68px] lg:text-[76px] text-ink lowercase">
                two lives.
                <br />
                one little <span className="italic text-terracotta">universe.</span>
              </h1>
              <p className="text-[17px] leading-[1.7] text-ink-soft max-w-md">
                somewhere between your morning and their night, there&apos;s a quiet little room
                that belongs only to the two of you.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link to="/signup" className="btn-warm">
                  <span>open a room for us</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link to="/app/demo" className="btn-soft">
                  peek inside a sample room
                </Link>
              </div>

              <p className="text-xs text-ink-muted pt-1">
                strictly two people per room · invite your partner with one private link.
              </p>
            </div>

            {/* Overlapping analog film prints — real warmth, natural imperfection */}
            <div className="lg:col-span-6 relative">
              <div className="relative mx-auto max-w-[490px] pt-4 pb-8">
                {/* Left film print */}
                <div className="relative z-10 w-[76%] sm:w-[68%] photo-print tape-strip -rotate-[2.4deg] hover:rotate-0 transition-transform duration-500">
                  <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-paper-soft">
                    <img
                      src="/images/tea-window.jpg"
                      alt="Morning tea cup and open notebook in quiet window light"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-2.5 px-1 font-serif text-[19px] text-ink leading-tight">
                    the tea was terrible, the light was nice.
                  </p>
                </div>

                {/* Right film print */}
                <div className="relative z-20 w-[74%] sm:w-[66%] ml-auto -mt-14 sm:-mt-20 photo-print rotate-[2deg] hover:rotate-0 transition-transform duration-500">
                  <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-paper-soft">
                    <img
                      src="/images/sky-window.jpg"
                      alt="Soft pastel late afternoon clouds from an apartment window"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-2.5 px-1 font-serif text-[19px] text-ink leading-tight">
                    looked at the same sky on the way home.
                  </p>
                </div>

                {/* Soft overlapping translucent whisper note */}
                <div className="relative z-30 tracing-sheet -mt-8 mx-auto w-[86%] sm:w-[76%] px-5 py-4">
                  <p className="text-[11px] text-terracotta mb-1 italic font-serif text-[16px]">
                    same moment · opened together
                  </p>
                  <p className="text-sm text-ink-soft leading-relaxed">
                    &ldquo;if we were in the same kitchen right now, i&apos;d steal your warm mug
                    and let you talk about your whole day.&rdquo;
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet handwritten letter section */}
        <section className="max-w-3xl mx-auto px-5 sm:px-8 py-16 sm:py-24 text-center">
          <div className="letter-sheet px-7 py-10 sm:px-14 sm:py-14 space-y-5">
            <h2 className="editorial-heading text-[38px] sm:text-[48px] text-ink lowercase">
              you can text all day and still miss{' '}
              <span className="italic text-terracotta">each other&apos;s ordinary life.</span>
            </h2>
            <p className="text-[16px] leading-[1.85] text-ink-soft max-w-xl mx-auto">
              chat apps turn love into unread badges and quick replies. a sleepy dog outside the
              bookstore, the song in the grocery store, a photo of rain on the sill — none of it
              feels urgent enough to send, so it vanishes.
            </p>
            <p className="font-serif italic text-[24px] text-ink pt-2">
              between gives the little things a quiet place to wait for them.
            </p>
          </div>
        </section>

        {/* Three gentle vignettes of life inside the room */}
        <section className="max-w-5xl mx-auto px-5 sm:px-8 py-14 sm:py-24 space-y-20 sm:space-y-28">
          {/* Vignette 1: Notes left on the table */}
          <div className="grid md:grid-cols-12 gap-8 md:gap-12 items-center">
            <div className="md:col-span-6 photo-print -rotate-[1.2deg]">
              <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-paper-soft">
                <img
                  src="/images/bookstore-corner.jpg"
                  alt="Sleepy dog curled up outside a quiet bookstore"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-2.5 px-1 font-serif text-[20px] text-ink">
                saw this little guy sleeping outside the bookshop. thought of you.
              </p>
            </div>
            <div className="md:col-span-6 space-y-4">
              <p className="font-serif italic text-[19px] text-sage">moments, not messages</p>
              <h3 className="editorial-heading text-[36px] sm:text-[42px] text-ink lowercase">
                leave pieces of your day like notes on the kitchen table.
              </h3>
              <p className="text-[15px] leading-[1.75] text-ink-soft">
                no typing bubbles, no read receipts, no rushing to answer. drop a photo, a quiet
                sentence, or a song — and let your person find it when their day slows down.
              </p>
              <div className="pt-2 inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-paper-warm border border-line/80 text-sm text-ink-soft">
                <Music2 className="w-4 h-4 text-terracotta shrink-0 stroke-[1.5]" />
                <span>a song that sounds like a Sunday with you</span>
              </div>
            </div>
          </div>

          {/* Vignette 2: Same Moment */}
          <div className="grid md:grid-cols-12 gap-8 md:gap-12 items-center">
            <div className="md:col-span-5 space-y-4 order-2 md:order-1">
              <p className="font-serif italic text-[19px] text-terracotta">same moment</p>
              <h3 className="editorial-heading text-[36px] sm:text-[42px] text-ink lowercase">
                answer apart. open them together.
              </h3>
              <p className="text-[15px] leading-[1.75] text-ink-soft">
                you both get the same gentle question. neither answer can be seen — not even by
                peeking — until both are tucked inside. then reveal them side by side.
              </p>
              <Link
                to="/app/demo/same-moment"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-terracotta hover:underline underline-offset-4 pt-1"
              >
                try it in the sample room <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="md:col-span-7 order-1 md:order-2">
              <div className="tracing-sheet p-6 sm:p-8 space-y-5">
                <p className="font-serif text-[29px] sm:text-[34px] leading-[1.15] text-ink">
                  &ldquo;what did the sky look like where you were today?&rdquo;
                </p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-2xl bg-sage-wash/60 border border-sage/25 p-4">
                    <p className="text-xs text-sage mb-1">from london · 9:10 pm</p>
                    <p className="text-sm text-ink leading-relaxed">
                      soft silver after rain. one stubborn streak of peach above the chimneys.
                    </p>
                  </div>
                  <div className="rounded-2xl bg-terracotta-wash/60 border border-terracotta/25 p-4">
                    <p className="text-xs text-terracotta mb-1">from brooklyn · 4:10 pm</p>
                    <p className="text-sm text-ink leading-relaxed">
                      pale dusty blue, quiet enough that i wished i was sitting next to you.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Vignette 3: Windowsill keepsakes & sealed letters */}
          <div className="grid md:grid-cols-12 gap-8 md:gap-12 items-center">
            <div className="md:col-span-6 photo-print rotate-[1deg]">
              <div className="aspect-[4/3] overflow-hidden rounded-[2px] bg-paper-soft">
                <img
                  src="/images/two-mugs.jpg"
                  alt="Two mismatched ceramic mugs and a folded postcard on a windowsill"
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <p className="mt-2.5 px-1 font-serif text-[20px] text-ink">
                keeping the second mug warm until we&apos;re in the same place.
              </p>
            </div>
            <div className="md:col-span-6 space-y-4">
              <p className="font-serif italic text-[19px] text-sage">time capsules &amp; keepsakes</p>
              <h3 className="editorial-heading text-[36px] sm:text-[42px] text-ink lowercase">
                save letters for rainy Sundays, and keep what made you smile.
              </h3>
              <p className="text-[15px] leading-[1.75] text-ink-soft">
                seal a note that stays locked until the day arrives. pin your favorite moments to
                your shared diary. collect tiny keepsakes that belong to the two of you — nobody
                else.
              </p>
            </div>
          </div>
        </section>

        {/* How two people join — simple, clear, warm */}
        <section className="max-w-4xl mx-auto px-5 sm:px-8 py-16 sm:py-24">
          <div className="tracing-sheet p-7 sm:p-11 text-center space-y-6">
            <p className="font-serif italic text-[20px] text-terracotta">just the two of you</p>
            <h2 className="editorial-heading text-[38px] sm:text-[48px] text-ink lowercase">
              one room. one private link.
            </h2>
            <p className="text-[15px] leading-[1.75] text-ink-soft max-w-lg mx-auto">
              create your account, open your room, and send your partner the private invite link.
              once they sign in, both of you stay right inside that same room every time you come
              back.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link to="/signup" className="btn-warm">
                <span>start our room</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/app/demo" className="btn-soft">
                wander the sample room
              </Link>
            </div>
            <p className="text-xs text-ink-muted">
              no streaks · no scores · no public feed · no pressure to reply.
            </p>
          </div>
        </section>
      </main>

      <footer className="max-w-5xl mx-auto px-5 sm:px-8 py-12 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-line/65 text-xs text-ink-muted pb-safe">
        <BrandMark size={18} />
        <div className="flex flex-wrap items-center gap-5">
          <Link to="/app/demo" className="hover:text-ink transition-colors">
            sample room
          </Link>
          <Link to="/login" className="hover:text-ink transition-colors">
            sign in
          </Link>
          <Link to="/signup" className="hover:text-ink transition-colors">
            create a room
          </Link>
          <span>© {new Date().getFullYear()} between</span>
        </div>
      </footer>
    </div>
  );
}
