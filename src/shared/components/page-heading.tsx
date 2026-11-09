import type { ReactNode } from "react";
export function PageHeading({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <div className="page-heading mb-7 flex flex-wrap items-center justify-between gap-4">
      <div>
        {eyebrow && (
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-[1.4px] text-slate-400">
            {eyebrow}
          </p>
        )}
        <h1 className="m-0 text-[28px] font-semibold tracking-[-1px] text-[#263247]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-[13px] text-slate-500">{description}</p>
        )}
      </div>
      {children}
    </div>
  );
}
