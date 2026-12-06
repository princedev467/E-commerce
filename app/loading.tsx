export default function Loading() {
  return (
    <div className="flex items-center justify-center py-24">
      <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600" />
      <span className="ml-3 text-slate-500">Loading...</span>
    </div>
  );
}
