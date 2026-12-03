"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";

interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "default" | "secondary";
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = "default", ...props }, ref) => {
    const variants = {
      default:
        "border border-white/10 bg-white/5 text-lunar px-2.5 py-0.5 rounded text-xs font-medium",
      secondary:
        "border border-violet/30 bg-violet/10 text-violet px-2.5 py-0.5 rounded text-xs font-medium",
    };
    return (
      <div
        ref={ref}
        className={cn("inline-flex items-center justify-center", variants[variant], className)}
        {...props}
      />
    );
  }
);
Badge.displayName = "Badge";

export { Badge };
