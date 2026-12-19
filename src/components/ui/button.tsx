import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

const variants = cva(
  "inline-flex items-center justify-center gap-2 rounded-2xl text-sm font-medium transition-all duration-200 active:scale-[0.97] disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "btn-shine bg-accent text-accent-fg shadow-[0_10px_30px_-10px_var(--accent)] hover:brightness-110 hover:shadow-[0_14px_40px_-8px_var(--accent)]",
        outline: "border border-border bg-card-2/60 hover:border-accent/60 hover:bg-card-2",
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
  const magnetic = (variant ?? "primary") === "primary" || variant === "outline";
  return <Comp data-magnetic={magnetic ? "" : undefined} className={cn(variants({ variant, size }), className)} {...props} />;
}
