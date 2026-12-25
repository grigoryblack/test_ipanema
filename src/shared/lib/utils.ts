import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Разрешает конфликты Tailwind при настройке компонентов shadcn/ui. */
export const cn = (...inputs: ClassValue[]) => twMerge(clsx(inputs));
