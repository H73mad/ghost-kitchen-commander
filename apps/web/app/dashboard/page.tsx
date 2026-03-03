import { KitchenBoard } from './kitchen-board';

export default function DashboardPage() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-rose-50 via-orange-50 to-amber-50 px-6 py-8">
      <div className="mx-auto max-w-7xl">
        <h1 className="text-3xl font-bold text-rose-900">Kitchen Command Center</h1>
        <p className="mt-2 text-rose-700">
          Manage menu cards, route orders, connect delivery services, and coordinate kitchen communications in one operations board.
        </p>
        <KitchenBoard />
      </div>
    </main>
  );
}
