export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 text-sm text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between">
        <p className="font-semibold text-slate-700">
          Shop<span className="text-indigo-600">Sphere</span> - built with Next.js,
          TypeScript, Drizzle ORM and PostgreSQL.
        </p>
        <p>Demo project by Prince Movaliya. Prices in INR.</p>
      </div>
    </footer>
  );
}
