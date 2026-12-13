import { OrderDetailsClient } from "./OrderDetailsClient";
import { OrderReturns } from "./OrderReturns";
import { getOrder } from "@/services/order.service";
import { getOrderReturns } from "@/services/return.service";
import { getWallet } from "@/services/wallet.service";
import { taka } from "@/types/order";
import Link from "next/link";
import { notFound } from "next/navigation";

export default async function OrderDetailsPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = await params;
  const order = await getOrder(orderId);

  if (!order) {
    notFound();
  }

  const canReturn = order.status === "delivered" || order.status === "closed";
  const [returns, wallet] = await Promise.all([
    canReturn ? getOrderReturns(order.id) : null,
    order.dueBdt > 0 ? getWallet() : null,
  ]);
  const walletBalance = wallet?.ok ? wallet.data.balanceBdt : 0;

  return (
    <OrderDetailsClient order={order}>
      {walletBalance > 0 && (
        <p className="mt-8 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800 dark:border-green-900 dark:bg-green-500/10 dark:text-green-300">
          You have {taka(walletBalance)} in your <Link href="/profile/wallet" className="font-semibold underline">wallet</Link>.
          {" "}When our team contacts you about this payment, ask them to use your wallet balance
          {walletBalance >= order.dueBdt ? " to pay it in full." : " toward it."}
        </p>
      )}
      {returns?.ok && <OrderReturns key={order.id} order={order} initialReturns={returns.data} />}
      {returns?.ok === false && (
        <p role="alert" className="mt-8 text-sm text-destructive">{returns.error}</p>
      )}
    </OrderDetailsClient>
  );
}
