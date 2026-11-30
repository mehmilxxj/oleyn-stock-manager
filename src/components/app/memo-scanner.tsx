import { useRef, useState } from "react";
import { Camera, Plus, Trash2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";

type Option = {
  id: string;
  name: string;
};

type ReviewItem = {
  productId: string;
  extractedName: string;
  quantity: string;
  cost: string;
};

type Props = {
  products: Option[];
  suppliers: Option[];
  onSaved: () => Promise<void>;
};

const fieldClass =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm";

function matchName(name: string, options: Option[]) {
  return (
    options.find(
      (option) =>
        option.name.trim().toLowerCase() ===
        name.trim().toLowerCase()
    )?.id ?? ""
  );
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () =>
      resolve(String(reader.result).split(",")[1]);

    reader.onerror = () =>
      reject(new Error("Unable to read image."));

    reader.readAsDataURL(file);
  });
}

export function MemoScanner({
  products,
  suppliers,
  onSaved,
}: Props) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [scanning, setScanning] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [draft, setDraft] = useState(false);
  const [supplier, setSupplier] = useState("");
  const [supplierName, setSupplierName] = useState("");
  const [reference, setReference] = useState("");
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [confidence, setConfidence] = useState("");
  const [latency, setLatency] = useState(0);
  const [memoTotal, setMemoTotal] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const pending = useRef<{
    signature: string;
    key: string;
  } | null>(null);

  const busy = scanning || saving;

  function clearDraft() {
    setDraft(false);
    setItems([]);
    setWarnings([]);
    setConfirmed(false);
    setSupplier("");
    setSupplierName("");
    setReference("");
    setConfidence("");
    setMemoTotal(null);
    setLatency(0);
  }

  function reset() {
    clearDraft();
    setFile(null);
    setError("");
    setSuccess("");

    if (preview) URL.revokeObjectURL(preview);
    setPreview("");
  }

  function chooseFile(selected: File | null) {
    reset();

    if (!selected) return;

    if (
      !["image/jpeg", "image/png", "image/webp"].includes(
        selected.type
      )
    ) {
      setError("Please choose a JPG, PNG or WebP image.");
      return;
    }

    if (selected.size > 5 * 1024 * 1024) {
      setError("Image must be smaller than 5 MB.");
      return;
    }

    setFile(selected);
    setPreview(URL.createObjectURL(selected));
  }

  async function scanMemo() {
    if (!file || busy) return;

    setScanning(true);
    setError("");
    setSuccess("");
    clearDraft();

    try {
      const imageBase64 = await readImage(file);

      const { data, error: functionError } =
        await supabase.functions.invoke("extract-memo", {
          body: {
            image_base64: imageBase64,
            mime_type: file.type,
          },
        });

      if (functionError) {
        let message = functionError.message;

        try {
          const response = await functionError.context.json();
          message = response.error || message;
        } catch {
          // Keep the original error message.
        }

        throw new Error(message);
      }

      if (!data?.success || !data.extracted) {
        throw new Error("No usable extraction returned.");
      }

      const extracted = data.extracted;

      if (
        !Array.isArray(extracted.items) ||
        extracted.items.length === 0
      ) {
        throw new Error("No purchase items detected.");
      }

      const name = String(extracted.supplier_name ?? "");

      setSupplierName(name);
      setSupplier(matchName(name, suppliers));
      setReference(String(extracted.reference_number ?? ""));
      setConfidence(String(extracted.confidence ?? "unknown"));
      setLatency(Number(data.latency_ms ?? 0));

      setMemoTotal(
        typeof extracted.total_amount === "number"
          ? extracted.total_amount
          : null
      );

      setWarnings(
        Array.isArray(extracted.warnings)
          ? extracted.warnings.map(String)
          : []
      );

      setItems(
        extracted.items.map(
          (item: {
            product_name?: string | null;
            quantity?: number | null;
            unit_cost?: number | null;
          }) => {
            const productName = String(
              item.product_name ?? ""
            );

            return {
              extractedName: productName,
              productId: matchName(productName, products),
              quantity:
                item.quantity == null
                  ? ""
                  : String(item.quantity),
              cost:
                item.unit_cost == null
                  ? ""
                  : String(item.unit_cost),
            };
          }
        )
      );

      setDraft(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "AI extraction failed."
      );
    } finally {
      setScanning(false);
    }
  }

  function updateItem(
    index: number,
    field: keyof ReviewItem,
    value: string
  ) {
    setItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );

    setConfirmed(false);
  }

  const total = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) || 0) *
        (Number(item.cost) || 0),
    0
  );

  const formatMoney = (value: number) =>
    `৳${value.toLocaleString("en-BD", {
      maximumFractionDigits: 2,
    })}`;

  async function savePurchase() {
    if (busy || !draft || !confirmed) return;

    setError("");

    if (!supplier || !reference.trim()) {
      setError("Select a supplier and enter a reference number.");
      return;
    }

    if (
      !items.length ||
      items.some(
        (item) =>
          !products.some((p) => p.id === item.productId) ||
          !item.quantity.trim() ||
          !item.cost.trim() ||
          !Number.isFinite(Number(item.quantity)) ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.cost)) ||
          Number(item.cost) < 0
      )
    ) {
      setError("Review all products, quantities and unit costs.");
      return;
    }

    if (
      new Set(items.map((item) => item.productId)).size !==
      items.length
    ) {
      setError(
        "Combine duplicate product rows before saving."
      );
      return;
    }

    const purchaseItems = items.map((item) => ({
      product_id: item.productId,
      quantity: Number(item.quantity),
      unit_cost: Number(item.cost),
    }));

    const signature = JSON.stringify({
      supplier,
      reference: reference.trim(),
      purchaseItems,
    });

    if (pending.current?.signature !== signature) {
      pending.current = {
        signature,
        key: crypto.randomUUID(),
      };
    }

    setSaving(true);

    try {
      const { error: saveError } = await supabase.rpc(
        "create_purchase",
        {
          p_supplier_id: supplier,
          p_reference_number: reference.trim(),
          p_items: purchaseItems,
          p_idempotency_key: pending.current.key,
          p_source: "ai_memo",
        }
      );

      if (saveError) {
        throw new Error(saveError.message);
      }

      pending.current = null;
      reset();

      setSuccess(
        "Reviewed purchase saved. Stock updated successfully."
      );

      await onSaved();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save purchase."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mb-5 rounded-xl border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-semibold">
            <Camera className="h-5 w-5 text-primary" />
            AI Supplier Memo Scanner
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Scan Bangla or English supplier memos.
            Review before saving.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={busy}
          onClick={() => {
            if (open) reset();
            setOpen(!open);
          }}
        >
          {open ? "Close scanner" : "Scan memo"}
        </Button>
      </div>

      {open && (
        <div className="mt-4 space-y-4 border-t pt-4">
          <label className="block text-sm font-medium">
            Upload supplier memo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              className={`${fieldClass} mt-2`}
              onChange={(e) =>
                chooseFile(e.target.files?.[0] ?? null)
              }
            />
          </label>

          {preview && (
            <img
              src={preview}
              alt="Uploaded supplier memo"
              className="max-h-64 w-full rounded-lg border object-contain"
            />
          )}

          <Button
            disabled={!file || busy}
            onClick={() => void scanMemo()}
          >
            {scanning
              ? "Reading memo..."
              : "Extract with AI"}
          </Button>

          <p className="text-xs text-muted-foreground">
            Images are sent to Google Gemini for extraction.
            Use sample memos without sensitive information.
            Nothing is saved automatically.
          </p>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-destructive/30 p-3"
            >
              <p className="text-sm text-destructive">
                {error}
              </p>

              <p className="mt-2 text-sm">
                Retry with a clearer image or use Add Purchase
                for manual entry.
              </p>
            </div>
          )}

          {success && (
            <p
              role="status"
              className="rounded-lg border p-3 text-sm text-success"
            >
              {success}
            </p>
          )}

          {draft && (
            <fieldset
              disabled={busy}
              className="space-y-4"
            >
              <div className="rounded-lg border border-warning/40 bg-warning/5 p-3">
                <h3 className="font-semibold">
                  Review extracted purchase
                </h3>

                <p className="mt-1 text-sm">
                  AI confidence: {confidence}
                  {" · "}
                  {(latency / 1000).toFixed(1)} seconds
                </p>

                <p className="mt-1 text-xs text-muted-foreground">
                  AI confidence is an estimate, not verified
                  accuracy. Check every field.
                </p>

                {warnings.map((warning, i) => (
                  <p key={i} className="mt-1 text-sm">
                    ⚠ {warning}
                  </p>
                ))}
              </div>

              <label className="block text-sm">
                Supplier detected: {supplierName || "Unknown"}

                <select
                  className={`${fieldClass} mt-1`}
                  value={supplier}
                  onChange={(e) => {
                    setSupplier(e.target.value);
                    setConfirmed(false);
                  }}
                >
                  <option value="">Select supplier</option>

                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                Memo / reference number

                <input
                  className={`${fieldClass} mt-1`}
                  value={reference}
                  onChange={(e) => {
                    setReference(e.target.value);
                    setConfirmed(false);
                  }}
                />
              </label>

              {items.map((item, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-lg border p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-medium">
                      Item {index + 1}:{" "}
                      {item.extractedName || "Unknown"}
                    </p>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setItems((previous) =>
                          previous.filter(
                            (_, i) => i !== index
                          )
                        );
                        setConfirmed(false);
                      }}
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>

                  <label className="block text-sm">
                    Match inventory product

                    <select
                      className={`${fieldClass} mt-1`}
                      value={item.productId}
                      onChange={(e) =>
                        updateItem(
                          index,
                          "productId",
                          e.target.value
                        )
                      }
                    >
                      <option value="">
                        Select product
                      </option>

                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-sm">
                      Quantity

                      <input
                        type="number"
                        min="0.001"
                        step="any"
                        className={`${fieldClass} mt-1`}
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(
                            index,
                            "quantity",
                            e.target.value
                          )
                        }
                      />
                    </label>

                    <label className="text-sm">
                      Unit cost (৳)

                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className={`${fieldClass} mt-1`}
                        value={item.cost}
                        onChange={(e) =>
                          updateItem(
                            index,
                            "cost",
                            e.target.value
                          )
                        }
                      />
                    </label>
                  </div>

                  <p className="text-right text-sm font-medium">
                    Line total:{" "}
                    {formatMoney(
                      (Number(item.quantity) || 0) *
                        (Number(item.cost) || 0)
                    )}
                  </p>
                </div>
              ))}

              <Button
                variant="outline"
                onClick={() => {
                  setItems((previous) => [
                    ...previous,
                    {
                      productId: "",
                      extractedName: "",
                      quantity: "",
                      cost: "",
                    },
                  ]);

                  setConfirmed(false);
                }}
              >
                <Plus className="h-4 w-4" />
                Add item
              </Button>

              <div className="space-y-2 rounded-lg border p-3">
                {memoTotal !== null && (
                  <p className="text-sm text-muted-foreground">
                    AI extracted total:{" "}
                    {formatMoney(memoTotal)}
                  </p>
                )}

                <p className="font-bold">
                  Reviewed total: {formatMoney(total)}
                </p>

                {memoTotal !== null &&
                  Math.abs(total - memoTotal) > 0.01 && (
                    <p className="text-sm text-warning">
                      ⚠ Total differs from the extracted memo.
                      Check quantities, costs and discounts.
                    </p>
                  )}
              </div>

              <label className="flex items-start gap-3 text-sm">
                <input
                  type="checkbox"
                  className="mt-1"
                  checked={confirmed}
                  onChange={(e) =>
                    setConfirmed(e.target.checked)
                  }
                />

                I have checked the supplier, reference,
                products, quantities and costs against the
                original memo.
              </label>

              <Button
                disabled={!confirmed || busy}
                onClick={() => void savePurchase()}
              >
                {saving
                  ? "Saving purchase..."
                  : "Confirm & save purchase"}
              </Button>
            </fieldset>
          )}
        </div>
      )}
    </section>
  );
}