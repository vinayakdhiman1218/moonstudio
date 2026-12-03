"use client";

import * as React from "react";
import { cn } from "@/components/ui/cn";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "destructive" | "outline" | "ghost" | "mag";
  size?: "default" | "sm" | "lg";
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", ...props }, ref) => {

    const variants = {
      default: "bg-ivory text-obsidian hover:bg-lunar/20 active:scale-[0.98] transition-transform duration-150",
      destructive: "bg-red-500 text-white hover:bg-red-600",
      outline: "border border-lunar/20 bg-transparent hover:bg-white/5",
      ghost: "hover:bg-white/5 hover:text-lunar",
      mag: "bg-ivory text-obsidian hover:bg-lunar/20 relative overflow-hidden",
    };

    const sizes = {
      default: "h-11 px-5 py-2 text-sm font-medium",
      sm: "h-9 px-3 text-xs font-medium",
      lg: "h-13 px-8 text-base font-medium",
    };

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-md font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet focus-visible:ring-offset-2 focus-visible:ring-offset-obsidian disabled:pointer-events-none disabled:opacity-50",
          variants[variant],
          sizes[size],
          className
        )}
        {...props}
      />
    );
  }
);

Button.displayName = "Button";

export { Button };
