import { PhoneFrame } from "@/components/ui/phone-frame";
import { ChatScreen, StaticBubble, ReceiptCard } from "@/components/ui/chat-mockup";

/**
 * Phone illustrations for the four feature sections. Each is a static
 * mockup (no animation) so the page doesn't have multiple competing
 * looping animations — only the hero loops. Every example reflects the real
 * Stellar USDC + PIN/WebAuthn confirmation flows shipped in this repository.
 */

/**
 * SendIllustration — shows a Stellar USDC transfer confirmed via Face ID / PIN.
 */
export function SendIllustration() {
  return (
    <div className="relative mx-auto w-fit">
      <PhoneFrame>
        <ChatScreen>
          <StaticBubble side="out" time="11:02">
            send 25 usdc to amara
          </StaticBubble>
          <StaticBubble side="in" time="11:02">
            Send 25 USDC to Amara? Tap your single-use link to confirm with Face ID or PIN.
          </StaticBubble>
          <StaticBubble side="out" time="11:03">
            Confirmed with PIN ✓
          </StaticBubble>
          <div className="flex justify-start">
            <ReceiptCard
              status="Sent on Stellar"
              statusTone="confirmed"
              amount="25 USDC"
              detail="to Amara (GCKF…4Q2P)"
              reference="tx_4P7M2N"
              time="11:03"
            />
          </div>
        </ChatScreen>
      </PhoneFrame>
    </div>
  );
}

/**
 * BalanceIllustration — shows a live Stellar USDC balance card.
 */
export function BalanceIllustration() {
  return (
    <div className="relative mx-auto w-fit">
      <PhoneFrame>
        <ChatScreen channel="telegram" subtitle="via Telegram">
          <StaticBubble side="out" time="14:40" channel="telegram">
            what&apos;s my balance?
          </StaticBubble>
          <div className="flex justify-start">
            <div className="w-[88%] rounded-2xl rounded-bl-md bg-white p-3 shadow-sm ring-1 ring-ink-200/40">
              <p className="text-[10px] font-medium uppercase tracking-wider text-ink-500">
                Your Stellar balance
              </p>
              <p className="mt-1 font-sans text-3xl font-semibold leading-none tabular-nums text-ink-900">
                148.50 USDC
              </p>
            </div>
          </div>
        </ChatScreen>
      </PhoneFrame>
    </div>
  );
}

/**
 * ReceiveIllustration — incoming Stellar USDC payment notification.
 */
export function ReceiveIllustration() {
  return (
    <div className="relative mx-auto w-fit">
      <PhoneFrame>
        <ChatScreen>
          <div className="flex justify-start">
            <ReceiptCard
              status="Received"
              statusTone="new"
              amount="50 USDC"
              detail="from Zara Designs on Stellar"
              reference="tx_9X3K1B"
              time="09:22"
            />
          </div>
          <StaticBubble side="in" time="9:22">
            Payment received on Stellar — your balance is now 198.50 USDC.
          </StaticBubble>
        </ChatScreen>
      </PhoneFrame>
    </div>
  );
}

/**
 * ContextIllustration — shows saved beneficiaries and 24h large-send protection.
 */
export function ContextIllustration() {
  return (
    <div className="relative mx-auto w-fit">
      <PhoneFrame>
        <ChatScreen channel="telegram" subtitle="via Telegram">
          <StaticBubble side="out" time="Mon" channel="telegram">
            send 10 usdc to chidi
          </StaticBubble>
          <StaticBubble side="in" time="Mon">
            ✓ Sent 10 USDC to Chidi on Stellar. Saved as a contact.
          </StaticBubble>
          <div className="my-1 flex items-center gap-2 text-[9px] uppercase tracking-widest text-ink-300">
            <span className="h-px flex-1 bg-ink-200" />
            today
            <span className="h-px flex-1 bg-ink-200" />
          </div>
          <StaticBubble side="out" time="13:20" channel="telegram">
            send 10 to chidi
          </StaticBubble>
          <StaticBubble side="in" time="13:20">
            Sending 10 USDC to Chidi — tap your confirm link to approve with Face ID or PIN.
          </StaticBubble>
        </ChatScreen>
      </PhoneFrame>
    </div>
  );
}
