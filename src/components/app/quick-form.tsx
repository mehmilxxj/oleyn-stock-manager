import { useId, useState } from "react";
import type { ReactNode } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export type FormField = {
  name: string;
  label: string;
  type?: "text" | "number" | "tel" | "date" | "select";
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string;
  /** Spans both columns on wider screens. */
  wide?: boolean;
};

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

// Entry form shown in a dialog. Placeholder only: submitting shows a notice and
// saves nothing until the backend is connected.
export function QuickFormDialog({
  trigger,
  title,
  description,
  fields,
  submitLabel,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  fields: FormField[];
  submitLabel?: string;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const formId = useId();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(event) => {
            event.preventDefault();
            setOpen(false);
            toast.info(t("common.demoSaved"));
          }}
        >
          {fields.map((field) => {
            const id = `${formId}-${field.name}`;
            return (
              <div key={field.name} className={cn("grid gap-1.5", field.wide && "sm:col-span-2")}>
                <Label htmlFor={id}>{field.label}</Label>
                {field.type === "select" ? (
                  <select id={id} name={field.name} defaultValue={field.defaultValue} className={fieldClass}>
                    {(field.options ?? []).map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id={id}
                    name={field.name}
                    type={field.type ?? "text"}
                    inputMode={field.type === "number" ? "numeric" : undefined}
                    placeholder={field.placeholder}
                    defaultValue={field.defaultValue}
                    className="h-11"
                  />
                )}
              </div>
            );
          })}
          <div className="mt-1 grid grid-cols-2 gap-2 sm:col-span-2">
            <Button type="button" variant="outline" size="touch" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button type="submit" size="touch">
              {submitLabel ?? t("common.save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
