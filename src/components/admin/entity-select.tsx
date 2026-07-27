"use client";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";

export interface NumberSelectOption {
  value: number;
  label: string;
}

interface NumberSelectProps {
  value: number | null;
  onValueChange: (value: number | null) => void;
  options: NumberSelectOption[];
  placeholder: string;
  disabled?: boolean;
  className?: string;
}

/** Select control backed by numeric ids (category/feature/role pickers). */
export function NumberSelect({
  value,
  onValueChange,
  options,
  placeholder,
  disabled,
  className,
}: NumberSelectProps) {
  return (
    <Select
      value={value}
      onValueChange={(next) => onValueChange(next)}
      disabled={disabled}
    >
      <SelectTrigger className={cn("w-full", className)}>
        <SelectValue>
          {(current: number | null) =>
            current == null
              ? placeholder
              : (options.find((option) => option.value === current)?.label ??
                placeholder)
          }
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.length === 0 && (
          <div className="px-2 py-3 text-center text-xs text-muted-foreground">
            موردی یافت نشد
          </div>
        )}
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
