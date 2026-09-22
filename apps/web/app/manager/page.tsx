import Link from 'next/link';

export default function ManagerHome() {
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">Manager dashboard</h1>
      <p className="text-muted">Daily operations. Property structure is available now.</p>
      <div className="flex gap-3 text-sm">
        <Link className="text-brand hover:underline" href="/manager/properties">
          Properties
        </Link>
        <Link className="text-brand hover:underline" href="/manager/rooms">
          Rooms &amp; Beds
        </Link>
        <Link className="text-brand hover:underline" href="/manager/occupancy">
          Occupancy
        </Link>
        <Link className="text-brand hover:underline" href="/manager/invoices">
          Invoices
        </Link>
        <Link className="text-brand hover:underline" href="/manager/rent-plans">
          Rent plans
        </Link>
      </div>
    </main>
  );
}
