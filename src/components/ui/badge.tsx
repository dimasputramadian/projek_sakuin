import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors",
  {
    variants: {
      variant: {
        default: "border-[#241A16]/20 bg-[#F3E7D7] text-[#241A16]",
        mint: "border-[#241A16]/20 bg-[#9ACEC8] text-[#241A16]",
        orange: "border-[#241A16]/20 bg-[#FCECD4] text-[#241A16]",
        ink: "border-[#241A16] bg-[#241A16] text-[#FAF2E8]",
        danger: "border-[#C94A38]/30 bg-[#FBE9E7] text-[#C94A38]",
        success: "border-[#2A7B6F]/30 bg-[#E3F3F0] text-[#2A7B6F]",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
