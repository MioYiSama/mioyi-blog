import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** shadcn's class-name helper, used by the mdxcn components. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
