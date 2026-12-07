export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 lg:mb-8">
      <h1 className="text-[1.75rem] font-bold leading-tight tracking-tight lg:text-4xl">{title}</h1>
      {children && <p className="mt-1.5 max-w-xl text-[15px] text-muted lg:text-base">{children}</p>}
    </div>
  );
}
