"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { Reveal } from "@/components/interactive/reveal";
import { MaskReveal } from "@/components/interactive/mask-reveal";
import { PhoneFrame } from "@/components/ui/phone-frame";
import { ChatScreen, StaticBubble } from "@/components/ui/chat-mockup";
import { EASE } from "@/lib/animation/variants";
import { cn } from "@/lib/utils/cn";

interface UseCase {
  id: string;
  label: string;
  amount: string;
  sentLabel: string;
  photos: [PhotoCard, PhotoCard];
  messages: Message[];
}

interface PhotoCard {
  title: string;
  subtitle: string;
  src: string;
  placement: string;
  objectPosition?: string;
}

interface Message {
  side: "in" | "out";
  text: string;
  time: string;
  receipt?: {
    status: string;
    amount: string;
    detail: string;
  };
}

const USE_CASES: UseCase[] = [
  {
    id: "freelance",
    label: "Freelancers",
    amount: "750 USDC",
    sentLabel: "client payout",
    photos: [
      {
        title: "Client call",
        subtitle: "Remote work",
        src: "/Images/Freelancer 1.png",
        placement: "left-0 top-[330px] h-[250px] w-[246px] lg:left-[5%] lg:top-[330px] lg:h-[321px] lg:w-[307px]",
        objectPosition: "object-center",
      },
      {
        title: "Studio desk",
        subtitle: "Settled on Stellar",
        src: "/Images/Freelancer 2.png",
        placement: "right-2 top-20 h-[230px] w-[220px] lg:right-[7%] lg:top-0 lg:h-[321px] lg:w-[307px]",
        objectPosition: "object-center",
      },
    ],
    messages: [
      { side: "out", text: "what's my address?", time: "10:14" },
      { side: "in", text: "Your Stellar address is GCKF…4Q2P. Share it to receive USDC.", time: "10:14" },
      { side: "out", text: "balance", time: "10:42" },
      {
        side: "in",
        text: "Payment received on Stellar.",
        time: "10:42",
        receipt: {
          status: "Received",
          amount: "750 USDC",
          detail: "from Nova Studio",
        },
      },
    ],
  },
  {
    id: "night-out",
    label: "Night Out",
    amount: "20 USDC",
    sentLabel: "share settled",
    photos: [
      {
        title: "Dinner table",
        subtitle: "Five friends",
        src: "/Images/nightout.jpg",
        placement: "right-0 top-[330px] h-[250px] w-[246px] lg:right-[4%] lg:top-[342px] lg:h-[321px] lg:w-[307px]",
        objectPosition: "object-center",
      },
      {
        title: "Late receipt",
        subtitle: "Share paid",
        src: "/Images/nightout 1.jpg",
        placement: "left-2 top-16 h-[230px] w-[220px] lg:left-[8%] lg:top-4 lg:h-[300px] lg:w-[286px]",
        objectPosition: "object-center",
      },
    ],
    messages: [
      { side: "out", text: "send 20 usdc to tobi", time: "21:08" },
      { side: "in", text: "Send 20 USDC to Tobi? Open your confirm link to approve with PIN or Face ID.", time: "21:08" },
      { side: "out", text: "Confirmed with Face ID ✓", time: "21:09" },
      {
        side: "in",
        text: "Settled on Stellar in ~5s.",
        time: "21:09",
        receipt: {
          status: "Sent",
          amount: "20 USDC",
          detail: "to Tobi",
        },
      },
    ],
  },
  {
    id: "families",
    label: "Families",
    amount: "180 USDC",
    sentLabel: "family support",
    photos: [
      {
        title: "Home errand",
        subtitle: "Sent to sibling",
        src: "/Images/families 1.jpg",
        placement: "left-3 top-20 h-[240px] w-[228px] lg:left-[12%] lg:top-[52px] lg:h-[321px] lg:w-[307px]",
        objectPosition: "object-center",
      },
      {
        title: "Weekend visit",
        subtitle: "Balance clear",
        src: "/Images/families 2.jpg",
        placement: "right-0 top-[380px] h-[240px] w-[228px] lg:right-[8%] lg:top-[332px] lg:h-[310px] lg:w-[300px]",
        objectPosition: "object-center",
      },
    ],
    messages: [
      { side: "out", text: "send 180 usdc to amara", time: "08:31" },
      { side: "in", text: "Send 180 USDC to Amara? Open your confirm link to authorize.", time: "08:31" },
      { side: "out", text: "Confirmed with PIN ✓", time: "08:32" },
      {
        side: "in",
        text: "Transfer complete on Stellar.",
        time: "08:32",
        receipt: {
          status: "Sent",
          amount: "180 USDC",
          detail: "to Amara Okeke",
        },
      },
    ],
  },
  {
    id: "small-business",
    label: "Small business Owners",
    amount: "250 USDC",
    sentLabel: "vendor paid",
    photos: [
      {
        title: "Shop counter",
        subtitle: "Vendor day",
        src: "/Images/small business owner 1.jpg",
        placement: "right-4 top-12 h-[240px] w-[230px] lg:right-[13%] lg:top-[18px] lg:h-[321px] lg:w-[307px]",
        objectPosition: "object-center",
      },
      {
        title: "Stock run",
        subtitle: "Receipt logged",
        src: "/Images/small business owner 2.jpg",
        placement: "left-0 top-[392px] h-[240px] w-[230px] lg:left-[6%] lg:top-[360px] lg:h-[310px] lg:w-[300px]",
        objectPosition: "object-center",
      },
    ],
    messages: [
      { side: "out", text: "send 250 usdc to ayo", time: "15:26" },
      { side: "in", text: "Ayo is in your saved contacts. Tap your secure link to confirm 250 USDC.", time: "15:26" },
      { side: "out", text: "Confirmed with Face ID ✓", time: "15:27" },
      {
        side: "in",
        text: "Vendor paid on Stellar with explorer receipt.",
        time: "15:27",
        receipt: {
          status: "Sent",
          amount: "250 USDC",
          detail: "to Ayo Supplies",
        },
      },
    ],
  },
];

export function UseCasesSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const activeCase = USE_CASES[activeIndex];

  useEffect(() => {
    const timeout = setTimeout(() => {
      setActiveIndex((current) => (current + 1) % USE_CASES.length);
    }, 15_000);

    return () => clearTimeout(timeout);
  }, [activeIndex]);

  return (
    <section id="use-cases" className="relative overflow-hidden bg-white px-3 py-16 sm:px-[72px] md:py-24">
      <div className="mx-auto max-w-[1296px]">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="flex flex-col items-center">
            <MaskReveal
              as="h2"
              text="Move money directly from chat"
              accent="from chat"
              className="justify-center font-display text-[32px] md:text-[52px] lg:text-[60px] font-medium leading-[1.04] tracking-[-0.02em] text-black"
            />
            <Reveal delay={0.15}>
              <p className="mt-4 text-base leading-relaxed text-ink-700 md:text-xl">
                How tella becomes part of everyday life
              </p>
            </Reveal>
          </div>

          <Reveal delay={0.2}>
            <div
              className="flex w-full max-w-full flex-wrap content-start items-start gap-1.5 rounded-2xl bg-[#F5F5F5] p-2 md:w-auto md:flex-nowrap md:overflow-x-auto"
              role="tablist"
              aria-label="Use case examples"
            >
              {USE_CASES.map((useCase, index) => {
                const isActive = index === activeIndex;

                return (
                  <button
                    key={useCase.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-controls={`use-case-panel-${useCase.id}`}
                    className={cn(
                      "relative shrink-0 rounded-xl px-4 py-2.5 text-sm leading-5 transition-colors md:px-5 md:py-3 md:text-lg",
                      isActive ? "text-black" : "text-ink-500 hover:text-black",
                    )}
                    onClick={() => setActiveIndex(index)}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="usecase-tab"
                        className="absolute inset-0 -z-10 rounded-xl bg-white shadow-soft"
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    {useCase.label}
                  </button>
                );
              })}
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.1}>
          <div
            id={`use-case-panel-${activeCase.id}`}
            role="tabpanel"
            className="relative mt-8 min-h-[760px] sm:mt-12 lg:min-h-[700px]"
          >
            <AnimatePresence mode="wait">
              <motion.div
                key={activeCase.id}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.5, ease: EASE }}
                className="absolute inset-0 flex items-center justify-center py-[60px]"
              >
                {activeCase.photos.map((photo, index) => (
                  <PersonaPhoto
                    key={`${activeCase.id}-${photo.title}`}
                    photo={photo}
                    index={index}
                  />
                ))}

                <div className="relative z-10">
                  <PhoneFrame className="!w-[303px] lg:!w-[330px]">
                    <ChatSurface useCase={activeCase} />
                  </PhoneFrame>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function PersonaPhoto({ photo, index }: { photo: PhotoCard; index: number }) {
  const mobilePlacement =
    index === 0
      ? "left-[-8px] top-[630px] h-[126px] w-[120px]"
      : "left-[253px] top-[-13px] h-[124px] w-[118px]";
  const desktopPlacement =
    index === 0
      ? "lg:left-[14px] lg:top-[383px] lg:h-[321px] lg:w-[307px]"
      : "lg:left-[959px] lg:top-0 lg:h-[321px] lg:w-[307px]";

  return (
    <div
      className={cn(
        "absolute z-20 rounded-[6px] bg-[#F5F5F5] p-[3px] shadow-soft transition-all duration-700 md:z-0 md:rounded-2xl md:p-2",
        mobilePlacement,
        desktopPlacement,
      )}
      aria-label={`${photo.title}: ${photo.subtitle}`}
      role="img"
    >
      <div className="relative h-full w-full overflow-hidden rounded-[5px] bg-[#F5F5F5] md:rounded-xl">
        <Image
          src={photo.src}
          alt={`${photo.title} - ${photo.subtitle}`}
          fill
          sizes="(min-width: 1024px) 307px, (min-width: 768px) 246px, 120px"
          className={cn("object-cover", photo.objectPosition)}
        />
        <div className="absolute inset-x-4 bottom-4 hidden rounded-lg bg-white/80 p-3 backdrop-blur-sm md:block">
          <p className="text-sm font-medium leading-5 text-black">{photo.title}</p>
          <p className="text-xs leading-4 text-ink-500">{photo.subtitle}</p>
        </div>
      </div>
    </div>
  );
}

function ChatSurface({ useCase }: { useCase: UseCase }) {
  return (
    <ChatScreen variant="compact" subtitle={useCase.label} align="end">
      {useCase.messages.map((message) => (
        <ChatMessage key={`${useCase.id}-${message.time}-${message.text}`} message={message} />
      ))}
    </ChatScreen>
  );
}

function ChatMessage({ message }: { message: Message }) {
  return (
    <StaticBubble side={message.side === "out" ? "out" : "in"} time={message.time}>
      <p>{message.text}</p>
      {message.receipt && (
        <div className="mt-2 rounded-xl bg-[#F5F5F5] p-2 text-ink-900">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[9px] font-medium uppercase tracking-wider text-ink-500">
              {message.receipt.status}
            </span>
            <span className="rounded-full bg-emerald-50 px-1.5 py-0.5 text-[8px] font-medium text-emerald-700">
              Confirmed
            </span>
          </div>
          <p className="mt-1 font-sans text-xl font-semibold leading-none tabular-nums text-black">
            {message.receipt.amount}
          </p>
          <p className="mt-1 text-[10px] text-ink-500">
            {message.receipt.detail}
          </p>
        </div>
      )}
    </StaticBubble>
  );
}
