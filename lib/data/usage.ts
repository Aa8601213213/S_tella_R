export interface UsageScene {
  id: string;
  title: string;
  description: string;
  amount: string;
  recipient: string;
  scene: "street-food" | "market" | "split-bill" | "barber";
}

export const USAGE_SCENES: UsageScene[] = [
  {
    id: "street-food",
    title: "Freelance payout, settled fast",
    description: "Client paid in Stellar USDC. Arrived in WhatsApp with an instant receipt and balance update.",
    amount: "250 USDC",
    recipient: "Nova Studio",
    scene: "street-food",
  },
  {
    id: "market",
    title: "Family remittance, sorted",
    description: "Typed a phone number, confirmed with Face ID, and settled on Stellar in ~5 seconds.",
    amount: "45 USDC",
    recipient: "Amara",
    scene: "market",
  },
  {
    id: "split-bill",
    title: "Split the client payout",
    description: "Agency paid in USDC. Tella sent each teammate their share straight to their saved Stellar contact.",
    amount: "80 USDC",
    recipient: "Chidi",
    scene: "split-bill",
  },
  {
    id: "barber",
    title: "Saved-contact transfer",
    description: "Send to a saved contact by name from WhatsApp or Telegram, confirmed with your PIN or device passkey.",
    amount: "20 USDC",
    recipient: "Tobi",
    scene: "barber",
  },
];
