/**
 * PageGridBackground - Componente reutilizable de fondo con degradado
 * Provides a consistent gradient background for all pages
 */

import { memo } from "react";
import { cn } from "@/lib/utils";

interface PageGridBackgroundProps {
  children: React.ReactNode;
  className?: string;
}

export const PageGridBackground = memo(function PageGridBackground({
  children,
  className = "",
}: PageGridBackgroundProps) {
  return (
    <div
      className={cn("page-animate relative isolate min-h-screen overflow-clip bg-background", className)}
    >
      <div className="relative">{children}</div>
    </div>
  );
});

PageGridBackground.displayName = "PageGridBackground";
