import type { ReactNode } from "react";
interface InternalPageHeaderProps {
  eyebrow: string;
  title: string;
  description: string;
  meta?: ReactNode;
}
export function InternalPageHeader({ eyebrow, title, description, meta }: InternalPageHeaderProps) {
  return <header className="ng-internal-page-header">
    <div>
      <p className="ng-internal-page-eyebrow">{eyebrow}</p>
      <h1>{title}</h1>
      <p>{description}</p>
    </div>
    {meta && <div>{meta}</div>}
  </header>;
}

