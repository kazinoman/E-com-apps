"use server";

import { isAxiosError } from "axios";
import { orders } from "@/lib/api/apiUrls";
import { api } from "@/lib/api/axios";
import type { OrderReturn, ReturnErrorResponse, ReturnRequest, ReturnResponse } from "@/types/return";

function returnError(error: unknown, fallback: string) {
  return isAxiosError<ReturnErrorResponse>(error)
    ? error.response?.data?.message || fallback
    : fallback;
}

export async function getOrderReturns(orderId: string) {
  try {
    const { data } = await api.get<ReturnResponse<OrderReturn[]>>(orders.returns(orderId));
    return { ok: true, data: data.data } as const;
  } catch (error) {
    return { ok: false, error: returnError(error, "Could not load returns. Please try again.") } as const;
  }
}

export async function requestOrderReturn(orderId: string, request: ReturnRequest) {
  try {
    const { data } = await api.post<ReturnResponse<OrderReturn>>(orders.returns(orderId), request);
    return { ok: true, data: data.data } as const;
  } catch (error) {
    return { ok: false, error: returnError(error, "Could not submit your return. Please try again.") } as const;
  }
}
