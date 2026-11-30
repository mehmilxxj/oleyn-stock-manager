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
  wide?: boolean;
  required?: boolean;
  min?: number;
};

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-background px-3 text-base shadow-sm focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring";

export function QuickFormDialog({
  trigger,
  title,
  description,
  fields,
  submitLabel,
  onSubmit,
}: {
  trigger: ReactNode;
  title: string;
  description: string;
  fields: FormField[];
  submitLabel?: string;
  onSubmit?: (values: Record<string, string>) => Promise<void>;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const formId = useId();

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!saving) {
          setOpen(value);
          setError("");
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>

      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <form
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={async (event) => {
            event.preventDefault();
            if (saving) return;

            const values = Object.fromEntries(
              Array.from(
                new FormData(event.currentTarget).entries()
              ).map(([key, value]) => [
                key,
                String(value).trim(),
              ])
            );

            setSaving(true);
            setError("");

            try {
              if (onSubmit) {
                await onSubmit(values);
                toast.success("Saved successfully");
              } else {
                toast.info(t("common.demoSaved"));
              }

              setOpen(false);
            } catch (err) {
              const message =
                err instanceof Error
                  ? err.message
                  : "Unable to save. Please try again.";

              setError(message);
              toast.error(message);
            } finally {
              setSaving(false);
            }
          }}
        >
          {fields.map((field) => {
            const id = `${formId}-${field.name}`;

            return (
              <div
                key={field.name}
                className={cn(
                  "grid gap-1.5",
                  field.wide && "sm:col-span-2"
                )}
              >
                <Label htmlFor={id}>{field.label}</Label>

                {field.type === "select" ? (
                  <select
                    id={id}
                    name={field.name}
                    defaultValue={field.defaultValue}
                    required={field.required}
                    disabled={saving}
                    className={fieldClass}
                  >
                    {(field.options ?? []).map((option) => (
                      <option
                        key={option.value}
                        value={option.value}
                      >
                        {option.label}
                      </option>
                    ))}
                  </select>
                ) : (
                  <Input
                    id={id}
                    name={field.name}
                    type={field.type ?? "text"}
                    inputMode={
                      field.type === "number"
                        ? "decimal"
                        : undefined
                    }
                    step={
                      field.type === "number"
                        ? "any"
                        : undefined
                    }
                    min={field.min}
                    required={field.required}
                    disabled={saving}
                    placeholder={field.placeholder}
                    defaultValue={field.defaultValue}
                    className="h-11"
                  />
                )}
              </div>
            );
          })}

          {error && (
            <p
              role="alert"
              className="text-sm text-destructive sm:col-span-2"
            >
              {error}
            </p>
          )}

          <div className="mt-1 grid grid-cols-2 gap-2 sm:col-span-2">
            <Button
              type="button"
              variant="outline"
              size="touch"
              disabled={saving}
              onClick={() => setOpen(false)}
            >
              {t("common.cancel")}
            </Button>

            <Button
              type="submit"
              size="touch"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : submitLabel ?? t("common.save")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}