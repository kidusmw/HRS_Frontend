import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import styles from "./button.module.css";

const buttonVariants = cva(
  cn(
    styles.root,
    "focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  ),
  {
    variants: {
      variant: {
        default: styles.primary,
        destructive: cn(
          styles.destructive,
          "focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40",
        ),
        outline: cn(styles.outline, "shadow-xs"),
        secondary: styles.secondary,
        ghost: styles.ghost,
        link: styles.link,
      },
      size: {
        default: styles.standard,
        sm: styles.small,
        lg: styles.large,
        icon: styles.icon,
        "icon-sm": styles.iconSmall,
        "icon-lg": styles.iconLarge,
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };
