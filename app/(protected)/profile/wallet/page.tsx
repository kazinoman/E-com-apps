import { getWallet } from "@/services/wallet.service";
import { taka } from "@/types/order";
import type { WalletEntry } from "@/types/wallet";

const dateFormat = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" });

function entryDescription(entry: WalletEntry) {
  if (entry.reversesEntryId) return "Previous wallet transaction reversed";

  switch (entry.type) {
    case "refund": return "Refund to your wallet";
    case "customer_advance": return "Advance payment for an order";
    case "customer_payment": return "Payment for an order";
    case "wallet_credit": return "Money added to your wallet";
    case "wallet_debit": return "Money taken from your wallet";
    default: return "Wallet adjustment";
  }
}

export default async function WalletPage() {
  const result = await getWallet();

  return (
    <div className="min-h-full w-full rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
      <h1 className="text-xl font-bold text-foreground">Wallet</h1>
      {result.ok ? (
        <>
          <div className="mt-6 rounded-2xl bg-[#F7F7FA] p-6 dark:bg-secondary">
            <p className="text-sm font-medium text-muted-foreground">Available balance</p>
            <p className="mt-1 text-2xl font-bold text-foreground">{taka(result.data.balanceBdt)}</p>
          </div>

          {result.data.entries.length ? (
            <ul className="mt-4 divide-y divide-border">
              {result.data.entries.map((entry) => {
                const amount = entry.balanceChangeBdt;
                return (
                  <li key={entry.id} className="flex items-center justify-between gap-4 py-4 text-sm">
                    <div>
                      <p className="font-medium text-foreground">{entryDescription(entry)}</p>
                      <time dateTime={entry.createdAt} className="text-muted-foreground">
                        {dateFormat.format(new Date(entry.createdAt))}
                      </time>
                    </div>
                    <span className="shrink-0 font-bold text-foreground">
                      {amount < 0 ? "−" : amount > 0 ? "+" : ""}{taka(Math.abs(amount))}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-6 text-sm text-muted-foreground">
              No wallet activity yet. Refunds you choose to keep as store credit appear here.
            </p>
          )}
        </>
      ) : (
        <p role="alert" className="mt-6 text-sm text-destructive">{result.error}</p>
      )}
    </div>
  );
}
