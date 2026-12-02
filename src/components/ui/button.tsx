import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#241A16] focus-visible:ring-offset-2 focus-visible:ring-offset-[#FAF2E8] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        default:
          "bg-[#241A16] text-[#FAF2E8] hover:bg-[#3A2C26] border border-[#241A16]",
        mint:
          "bg-[#9ACEC8] text-[#241A16] hover:bg-[#88C2BB] border border-[#241A16]",
        orange:
          "bg-[#E99B35] text-[#241A16] hover:bg-[#DC8E28] border border-[#241A16]",
        outline:
          "border border-[#241A16] bg-white text-[#241A16] hover:bg-[#F3E7D7]",
        subtle:
          "border border-[#E2D5C5] bg-[#F3E7D7] text-[#241A16] hover:bg-[#EAE0D0]",
        ghost:
          "text-[#241A16] hover:bg-[#F3E7D7]",
        danger:
          "bg-[#C94A38] text-white hover:bg-[#B23E2E] border border-[#241A16]",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        lg: "h-12 px-6 text-base",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
