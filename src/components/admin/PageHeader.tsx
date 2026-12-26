export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-black sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, description, children, id, className = "" }: { title?: string; description?: string; children: React.ReactNode; id?: string; className?: string }) {
  return (
    <section id={id} className={`card scroll-mt-6 p-5 sm:p-6 ${className}`}>
      {title && (
        <div className="mb-5">
          <h2 className="text-lg font-extrabold">{title}</h2>
          {description && <p className="mt-1 text-sm text-ink-muted">{description}</p>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({ label, name, hint, children }: { label: string; name?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {children}
      {hint && <p className="help">{hint}</p>}
    </div>
  );
}
