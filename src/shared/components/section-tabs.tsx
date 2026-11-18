"use client";
import { Button } from "@/shared/ui/button";
export function SectionTabs({
  items,
  value,
  onChange,
  label = "Sections",
}: {
  items: readonly string[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}) {
  return (
    <nav className="section-navigation" aria-label={label}>
      {items.map((item) => (
        <Button
          variant="unstyled"
          key={item}
          type="button"
          aria-current={value === item ? "page" : undefined}
          onClick={() => onChange(item)}
        >
          {item}
        </Button>
      ))}
    </nav>
  );
}
