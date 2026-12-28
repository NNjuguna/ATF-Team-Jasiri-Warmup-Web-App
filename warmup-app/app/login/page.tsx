import { SignIn } from '@clerk/nextjs';

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-400 text-lg font-black text-slate-950">
        W
      </span>
      <span className="text-xl font-bold tracking-tight text-slate-950">WarmUp</span>
    </div>
  );
}

export default function LoginPage() {
  return (
    <main className="relative isolate min-h-[calc(100svh-4rem)] overflow-hidden bg-[#f5f7f4] text-slate-950">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 top-20 size-96 rounded-full bg-emerald-200/40 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 right-0 size-[30rem] rounded-full bg-amber-100/70 blur-3xl"
      />

      <div className="relative mx-auto grid min-h-[calc(100svh-4rem)] max-w-7xl items-center gap-10 px-5 py-10 sm:px-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:px-12">
        <section className="hidden min-h-[34rem] flex-col justify-between rounded-[2rem] bg-slate-950 p-10 text-white shadow-2xl shadow-slate-900/10 lg:flex xl:p-14">
          <Brand />

          <div className="max-w-xl">
            <p className="mb-5 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-300">
              Make space to begin
            </p>
            <h1 className="text-5xl font-semibold leading-[1.08] tracking-tight xl:text-6xl">
              Small starts.
              <br />
              Strong momentum.
            </h1>
            <p className="mt-6 max-w-md text-lg leading-8 text-slate-300">
              A calmer place to organize your warm-ups, focus on what matters, and keep moving.
            </p>
          </div>

          <div className="max-w-md rounded-2xl border border-white/10 bg-white/[0.06] p-5">
            <p className="text-sm font-medium text-slate-300">A simple way to start</p>
            <div className="mt-4 flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-400/15 text-sm font-semibold text-emerald-300">
                1
              </span>
              <span className="text-sm text-white">Choose one small thing to focus on</span>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-emerald-400/15 text-sm font-semibold text-emerald-300">
                2
              </span>
              <span className="text-sm text-white">Build momentum at your own pace</span>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md">
          <div className="mb-8 lg:hidden">
            <Brand />
          </div>

          <div className="mb-7">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-emerald-700">
              Welcome back
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">
              Sign in to WarmUp
            </h2>
            <p className="mt-3 leading-6 text-slate-600">
              Pick up where you left off and get ready for what is next.
            </p>
          </div>

          <div className="rounded-3xl border border-slate-200/80 bg-white p-2 shadow-xl shadow-slate-900/5 sm:p-4">
            <SignIn />
          </div>

          <p className="mt-6 text-center text-sm text-slate-500">
            Your lists and progress will be waiting for you.
          </p>
        </section>
      </div>
    </main>
  );
}
