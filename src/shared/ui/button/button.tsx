import { buttonVariants } from "./button.constants";
import { cn } from "@/shared/lib/utils";
import * as Slot from "@radix-ui/react-slot";

import type { ButtonProps } from "./button.types";

/** Кнопка действия shadcn/ui (Button). */
export const Button = (props: ButtonProps) => {
  const {
    className,
    variant = "default",
    size = "default",
    asChild = false,
    ...rest
  } = props;

  const Comp = asChild ? Slot.Root : "button";

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...rest}
    />
  );
};
