import {
  Show,
  SignInButton,
  SignUpButton,
} from '@clerk/nextjs';
import TaskWorkspace from './components/task-workspace';

const previewTasks: { label: string; done: boolean }[] = [
  { label: 'Plan your week', done: true },
  { label: 'Take one thing at a time', done: false },
  { label: 'Leave a little room to breathe', done: false },
];

export const instant = false;

function Brand() {
  return (
    <div className="flex items-center gap-3">
      <span className="flex size-9 items-center justify-center rounded-xl bg-emerald-400 text-sm font-black text-slate-950">
        TD
      </span>
      <span className="text-lg font-semibold tracking-tight text-slate-950">
        to-do-daily
      </span>
    </div>
  );
}

function WelcomePage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8f5] text-slate-950">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-8">
        <Brand />
        <div className="flex items-center gap-2">
          <SignInButton mode="modal">
            <button className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 transition hover:bg-white hover:text-slate-950">
              Sign in
            </button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-700">
              Create account
            </button>
          </SignUpButton>
        </div>
      </header>

      <section className="mx-auto grid min-h-[calc(100svh-5rem)] w-full max-w-7xl items-center gap-12 px-5 py-12 sm:px-8 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
        <div className="max-w-xl">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white/80 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-emerald-800">
            <span className="size-2 rounded-full bg-emerald-500" />
            A little more organisation
          </p>
          <h1 className="text-5xl font-semibold leading-[1.05] tracking-[-0.055em] sm:text-6xl lg:text-7xl">
            Make room for
            <span className="block text-emerald-700">what matters.</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-slate-600">
            A calm, simple place to collect your tasks, plan your next step, and
            keep moving.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <SignUpButton mode="modal">
              <button className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-slate-950 shadow-sm transition hover:bg-emerald-400">
                Get started
              </button>
            </SignUpButton>
            <SignInButton mode="modal">
              <button className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50">
                I already have an account
              </button>
            </SignInButton>
          </div>
          <p className="mt-4 text-sm text-slate-500">
            Your lists are private and saved to your account.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-lg">
          <div className="absolute -inset-8 rounded-[3rem] bg-emerald-200/35 blur-3xl" />
          <div className="relative rotate-1 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_28px_80px_-35px_rgba(15,23,42,0.3)] sm:p-8">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <div>
                <p className="text-xs font-medium uppercase tracking-[0.16em] text-slate-400">
                  My workspace
                </p>
                <h2 className="mt-1 text-xl font-semibold tracking-tight">
                  A fresh start
                </h2>
              </div>
              <span className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700">
                Today
              </span>
            </div>
            <div className="space-y-1 py-5">
              {previewTasks.map(({ label, done }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-xl px-3 py-3"
                >
                  <span
                    className={`flex size-5 items-center justify-center rounded-md border ${
                      done
                        ? 'border-emerald-500 bg-emerald-500 text-white'
                        : 'border-slate-300 bg-white'
                    }`}
                  >
                    {done ? (
                      <svg viewBox="0 0 16 16" className="size-3" fill="none">
                        <path
                          d="m3 8 3.2 3.2L13 4.5"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2"
                        />
                      </svg>
                    ) : null}
                  </span>
                  <span
                    className={`text-sm ${
                      done ? 'text-slate-400 line-through' : 'text-slate-700'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
            <div className="rounded-xl border border-dashed border-slate-200 px-4 py-3 text-sm text-slate-400">
              + Add a task
            </div>
            <div className="mt-6 flex items-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400">
              <span className="size-2 rounded-full bg-emerald-400" />
              Simple by design. Yours to shape.
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function HomePage() {
  return (
    <>
      <Show when="signed-out">
        <WelcomePage />
      </Show>
      <Show when="signed-in">
        <TaskWorkspace />
      </Show>
    </>
  );
}
