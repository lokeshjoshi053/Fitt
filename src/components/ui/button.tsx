import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-medium transition-all duration-200 active:scale-[0.97] disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-accent text-accent-fg shadow-[0_8px_24px_-8px_var(--accent)] hover:brightness-110",
        outline: "border border-border bg-card-2/60 hover:border-fg/25 hover:bg-card-2",
        ghost: "hover:bg-fg/[0.06]",
        danger: "border border-border text-danger hover:bg-danger/10",
      },
      size: { default: "min-h-11 px-4", icon: "size-11" },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export function Button({
  className, variant, size, asChild, ...props
}: ComponentProps<"button"> & VariantProps<typeof variants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(variants({ variant, size }), className)} {...props} />;
}
