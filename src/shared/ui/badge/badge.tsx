import { badgeVariants } from "./badge.constants";
import { cn } from "@/shared/lib/utils";
import * as Slot from "@radix-ui/react-slot";

import type { BadgeProps } from "./badge.types";

/** Метка состояния shadcn/ui (Badge). */
export const Badge = (props: BadgeProps) => {
  const { className, variant = "default", asChild = false, ...rest } = props;

  const Comp = asChild ? Slot.Root : "span";

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...rest}
    />
  );
};
