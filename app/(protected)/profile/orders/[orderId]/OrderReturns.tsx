"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Dialog } from "radix-ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { requestOrderReturn } from "@/services/return.service";
import { taka, type Order } from "@/types/order";
import type { OrderReturn, RefundMethod } from "@/types/return";

const refundMethods: Record<RefundMethod, string> = {
  wallet: "your wallet",
  bkash: "bKash",
  nagad: "Nagad",
  bank: "your bank account",
  cash: "cash",
};

function returnStatusLabel(entry: OrderReturn) {
  switch (entry.status) {
    case "requested": return "Waiting for our review";
    case "approved": return "Approved — we will arrange pickup";
    case "rejected": return "Not approved";
    case "collected": return "Picked up";
    case "received": return "Received at our warehouse";
    case "refunded": {
      if (entry.refundAmountBdt == null || !entry.refundMethod) return "Refunded";
      const amount = taka(entry.refundAmountBdt);
      return entry.refundMethod === "cash"
        ? `Refunded ${amount} in cash`
        : `Refunded ${amount} to ${refundMethods[entry.refundMethod]}`;
    }
    case "closed": return "Closed";
  }
}

export function OrderReturns({ order, initialReturns }: { order: Order; initialReturns: OrderReturn[] }) {
  const [returns, setReturns] = useState(initialReturns);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [pending, startTransition] = useTransition();

  const reserved = new Map<string, number>();
  for (const entry of returns) {
    if (entry.status === "rejected") continue;
    for (const item of entry.items) {
      reserved.set(item.orderItemId, (reserved.get(item.orderItemId) ?? 0) + item.quantity);
    }
  }
  const available = order.items
    .map((item) => ({ ...item, max: item.quantity - (reserved.get(item.id) ?? 0) }))
    .filter((item) => item.max > 0);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const values = new FormData(event.currentTarget);
    const reason = String(values.get("reason") ?? "").trim();
    const items = available
      .map(({ id }) => ({ orderItemId: id, quantity: Number(values.get(`quantity-${id}`)) }))
      .filter(({ quantity }) => quantity > 0);

    if (!items.length || !reason) {
      setError("Choose at least one item to return and enter a reason.");
      return;
    }

    setError("");
    startTransition(async () => {
      try {
        const result = await requestOrderReturn(order.id, { items, reason });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setReturns((current) => [result.data, ...current]);
        setSuccess("Return request sent. We’ll review it and let you know what happens next.");
        setOpen(false);
      } catch {
        setError("Could not submit your return. Please try again.");
      }
    });
  }

  return (
    <section className="mt-8 space-y-4 border-t border-border pt-6">
      <Dialog.Root open={open} onOpenChange={(nextOpen) => {
        if (pending) return;
        if (nextOpen) setError("");
        setOpen(nextOpen);
      }}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-foreground">Returns</h2>
          <Dialog.Trigger asChild>
            <Button type="button" variant="outline" size="sm" disabled={!available.length}>
              Return items
            </Button>
          </Dialog.Trigger>
        </div>

        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90dvh] w-[calc(100%-2rem)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-card p-6 text-foreground shadow-xl">
            <Dialog.Title className="text-lg font-bold">Return items</Dialog.Title>
            <Dialog.Description className="mt-2 text-sm text-muted-foreground">
              Enter how many of each item you want to return. Leave the rest at 0.
            </Dialog.Description>
            <form onSubmit={submit} className="mt-4">
              <fieldset disabled={pending} className="space-y-4">
                {available.map((item) => (
                  <label key={item.id} className="flex items-center justify-between gap-4 text-sm">
                    <span>{item.title}<small className="block text-muted-foreground">Up to {item.max}</small></span>
                    <Input type="number" name={`quantity-${item.id}`} min={0} max={item.max} step={1}
                      defaultValue={0} className="w-20 shrink-0 px-2 text-foreground" />
                  </label>
                ))}
                <label className="block text-sm font-medium">
                  Why are you returning these items?
                  <textarea name="reason" required maxLength={500} rows={3}
                    className="mt-2 w-full rounded-lg border border-input bg-transparent p-3 text-sm" />
                </label>
              </fieldset>
              {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
              <div className="mt-4 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <Button type="button" variant="outline" size="lg" disabled={pending}>Cancel</Button>
                </Dialog.Close>
                <Button type="submit" size="lg" className="w-auto px-4" disabled={pending}>
                  {pending ? "Submitting…" : "Submit"}
                </Button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      <p role="status" className="text-sm text-green-700 empty:hidden dark:text-green-400">{success}</p>
      {!available.length && <p className="text-sm text-muted-foreground">No items are available to return.</p>}

      {returns.length > 0 && (
        <ul className="space-y-3">
          {returns.map((entry) => (
            <li key={entry.id} className="space-y-2 rounded-2xl border border-border p-4 text-sm">
              <Badge variant={entry.status === "rejected" ? "destructive" : "secondary"}
                className="h-auto max-w-full whitespace-normal text-left">
                {returnStatusLabel(entry)}
              </Badge>
              <ul className="font-medium">
                {entry.items.map((item) => (
                  <li key={item.orderItemId}>{item.quantity} × {item.orderItem.titleSnap}</li>
                ))}
              </ul>
              <p className="break-words text-muted-foreground"><strong>Reason</strong> {entry.reason}</p>
              {entry.status === "rejected" && entry.reviewNote && (
                <p className="break-words text-muted-foreground"><strong>Review note</strong> {entry.reviewNote}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
