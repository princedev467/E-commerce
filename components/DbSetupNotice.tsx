export default function DbSetupNotice({ message }: { message?: string }) {
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-amber-300 bg-amber-50 p-6 text-amber-900">
      <h2 className="text-lg font-semibold">Database not reachable yet</h2>
      <p className="mt-2 text-sm leading-relaxed">
        The product catalogue is loaded from PostgreSQL. To run the store locally:
      </p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm">
        <li>Copy <code>.env.example</code> to <code>.env</code> and set <code>DATABASE_URL</code> and <code>JWT_SECRET</code>.</li>
        <li>Run <code>npm run db:push</code> (or <code>npm run db:migrate</code>) to create the tables.</li>
        <li>Run <code>npm run db:seed</code> to load the product catalogue and admin user.</li>
        <li>Refresh this page.</li>
      </ol>
      {message && <p className="mt-3 text-xs text-amber-700">Details: {message}</p>}
    </div>
  );
}
