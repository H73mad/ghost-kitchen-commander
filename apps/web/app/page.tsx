import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col justify-center px-6">
      <p className="text-sm font-medium uppercase tracking-wide text-slate-500">Ghost Kitchen Commander</p>
      <h1 className="mt-2 text-4xl font-bold text-slate-900">Run your kitchen like an F1 pit wall.</h1>
      <p className="mt-4 max-w-2xl text-slate-600">
        Track incoming orders, move tickets through prep, and keep your on-time rate high with a live operations board.
      </p>
      <div className="mt-8">
        <Link
          href="/dashboard"
          className="rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-700"
        >
          Open Command Center
        </Link>
      </div>
    </main>
  );
}
