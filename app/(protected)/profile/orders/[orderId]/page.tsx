import { OrderDetailsClient } from "./OrderDetailsClient";
import { OrderReturns } from "./OrderReturns";
import { getOrder } from "@/services/order.service";
import { getOrderReturns } from "@/services/return.service";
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
  const returns = canReturn ? await getOrderReturns(order.id) : null;

  return (
    <OrderDetailsClient order={order}>
      {returns?.ok && <OrderReturns key={order.id} order={order} initialReturns={returns.data} />}
      {returns?.ok === false && (
        <p role="alert" className="mt-8 text-sm text-destructive">{returns.error}</p>
      )}
    </OrderDetailsClient>
  );
}
