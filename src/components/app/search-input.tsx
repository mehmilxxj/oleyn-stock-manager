import { Search } from "lucide-react";
import { useState } from "react";

import { Input } from "@/components/ui/input";

// Keeps its own text so typing stays instant while the page updates the URL.
export function SearchInput({
  initialValue,
  onChange,
  placeholder,
}: {
  initialValue: string;
  onChange: (value: string) => void;
  placeholder: string;
}) {
  const [value, setValue] = useState(initialValue);
  return (
    <div className="relative w-full sm:max-w-xs">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input
        type="search"
        value={value}
        aria-label={placeholder}
        placeholder={placeholder}
        onChange={(event) => {
          setValue(event.target.value);
          onChange(event.target.value);
        }}
        className="h-11 bg-background pl-9"
      />
    </div>
  );
}
