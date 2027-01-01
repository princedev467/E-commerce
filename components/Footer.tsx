import Logo from "./Logo";
import InstallAppButton from "./InstallAppButton";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-8 text-sm text-slate-500 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3">
          <Logo markClassName="h-8 w-8" textClassName="text-lg" />
          <span>built with Next.js, TypeScript, Drizzle ORM and PostgreSQL.</span>
        </div>
        <div className="flex items-center gap-3">
          <InstallAppButton />
          <p>Demo project by Prince Movaliya. Prices in INR.</p>
        </div>
      </div>
    </footer>
  );
}
