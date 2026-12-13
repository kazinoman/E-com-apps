"use server";

import { isAxiosError } from "axios";
import { profile } from "@/lib/api/apiUrls";
import { api } from "@/lib/api/axios";
import type { WalletErrorResponse, WalletResponse } from "@/types/wallet";

export async function getWallet() {
  try {
    const { data } = await api.get<WalletResponse>(profile.wallet);
    return { ok: true, data: data.data } as const;
  } catch (error) {
    const message = isAxiosError<WalletErrorResponse>(error) ? error.response?.data?.message : undefined;
    return { ok: false, error: message || "Could not load your wallet. Please try again." } as const;
  }
}
