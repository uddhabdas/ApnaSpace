import Link from 'next/link';

export default function OwnerHome() {
  return (
    <main className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Owner dashboard</h1>
        <p className="mt-2 text-muted">
          Manage properties, rooms, and beds for the current tenant. Full analytics arrive in Phase
          11.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Link href="/owner/properties" className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-medium">Properties</h2>
          <p className="mt-1 text-sm text-muted">Buildings, floors, structure</p>
        </Link>
        <Link href="/owner/rooms" className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-medium">Rooms &amp; Beds</h2>
          <p className="mt-1 text-sm text-muted">Inventory and availability</p>
        </Link>
        <Link href="/owner/occupancy" className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-medium">Occupancy</h2>
          <p className="mt-1 text-sm text-muted">Live bed utilization</p>
        </Link>
        <Link href="/owner/invoices" className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-medium">Invoices</h2>
          <p className="mt-1 text-sm text-muted">Draft, issue, and track rent</p>
        </Link>
        <Link href="/owner/rent-plans" className="rounded-lg border border-slate-200 bg-white p-5">
          <h2 className="font-medium">Rent plans</h2>
          <p className="mt-1 text-sm text-muted">Templates for stay terms</p>
        </Link>
      </div>
    </main>
  );
}
