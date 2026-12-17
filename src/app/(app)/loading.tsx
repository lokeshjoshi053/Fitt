export default function Loading() {
  return (
    <div className="space-y-4 pt-6" role="status" aria-label="Loading">
      <div className="skeleton h-12 w-56" />
      <div className="skeleton h-56" />
      <div className="grid grid-cols-2 gap-4"><div className="skeleton h-28" /><div className="skeleton h-28" /></div>
      <div className="skeleton h-72" />
    </div>
  );
}
