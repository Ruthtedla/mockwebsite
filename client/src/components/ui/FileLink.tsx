export function FileLink({ url }: { url?: string | null }) {
  if (!url) return <>—</>;
  return (
    <a href={url} target="_blank" rel="noreferrer" className="text-emerald-600 underline hover:text-emerald-800">
      View
    </a>
  );
}
