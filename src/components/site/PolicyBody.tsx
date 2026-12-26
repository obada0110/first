export function PolicyBody({ policy }: { policy: { title: string; body: string; updatedLabel: string } }) {
  const paragraphs = policy.body.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean);
  return (
    <article className="container-x max-w-3xl py-14 sm:py-20">
      <h1 className="text-3xl font-black sm:text-4xl">{policy.title}</h1>
      {policy.updatedLabel && <p className="mt-2 text-sm text-ink-muted">{policy.updatedLabel}</p>}
      <div className="prose-ar mt-8">
        {paragraphs.map((p, i) => (
          <p key={i} className="whitespace-pre-line">{p}</p>
        ))}
      </div>
    </article>
  );
}
