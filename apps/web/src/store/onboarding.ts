"use client";

import { create } from "zustand";

type BotInfo = {
  id: number;
  username: string;
  firstName?: string;
};

type LandingInfo = {
  name: string;
  description?: string;
  category?: string;
};

type OnboardingState = {
  initData?: string;
  botToken?: string;
  botInfo?: BotInfo;
  landingInfo?: LandingInfo;
  templateId?: string;
  plan?: "PRO" | "PREMIUM";
  setInitData: (initData: string) => void;
  setBot: (token: string, info: BotInfo) => void;
  setLandingInfo: (info: LandingInfo) => void;
  setTemplate: (templateId: string) => void;
  setPlan: (plan: "PRO" | "PREMIUM") => void;
  reset: () => void;
};

export const useOnboardingStore = create<OnboardingState>((set) => ({
  initData: undefined,
  botToken: undefined,
  botInfo: undefined,
  landingInfo: undefined,
  templateId: undefined,
  plan: undefined,
  setInitData: (initData) => set({ initData }),
  setBot: (token, info) => set({ botToken: token, botInfo: info }),
  setLandingInfo: (info) => set({ landingInfo: info }),
  setTemplate: (templateId) => set({ templateId }),
  setPlan: (plan) => set({ plan }),
  reset: () =>
    set({
      initData: undefined,
      botToken: undefined,
      botInfo: undefined,
      landingInfo: undefined,
      templateId: undefined,
      plan: undefined
    })
}));



