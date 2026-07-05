// PricingCharts.jsx
import React, { useState, useMemo } from "react";
import EyeIcon from "../../../assets/images/influencer/earning/white-eye-icon.svg";
import BgImage from '../../../assets/images/influencer/campaign/bg-campaignDetail-milestone.svg'

/* ---------- CONSTANT SCALE ---------- */
// const SCALE = [100, 200, 500, 1000, 1500, 2000];

/* ---------- RESPONSIVE PRICING BAR ---------- */
const PricingBar = ({ tiers = [], currentViews = 0 }) => {
  if (!tiers.length) return null;
  const SCALE = tiers
  .map(t => Number(t.views))
  .sort((a, b) => a - b);
  /* map tier amounts by view */
  const amountMap = {};
  tiers.forEach(t => {
    amountMap[Number(t.views)] = t.payment;
  });

  const views = 1200;

  /* find progress across full SCALE (segmented) */
  let progress = 0;
  for (let i = 1; i < SCALE.length; i++) {
    const prev = SCALE[i - 1];
    const next = SCALE[i];

    if (views >= next) {
      progress = (i / (SCALE.length - 1)) * 100;
    } else {
      if (views > prev) {
        const seg = (views - prev) / (next - prev);
        progress = ((i - 1 + seg) / (SCALE.length - 1)) * 100;
      }
      break;
    }
  }
  if (views >= SCALE[SCALE.length - 1]) progress = 100;

  return (
    <div
      className="
        relative rounded-[18px] overflow-hidden
        bg-gradient-to-r from-[#2B0A66] to-[#2B0A66] text-white
        px-6 py-6
        sm:px-10 sm:py-6
      "
      aria-hidden={false}
    >
      {/* background image overlay - responsive object-fit */}
      <img
        src={BgImage}
        alt=""
        className="absolute inset-0 w-full h-full pointer-events-none
                   opacity-70
                   object-contain sm:object-cover"
      />

      {/* content wrapper to keep on top */}
      <div className="relative z-10">

        {/* labels - horizontally scrollable on very small screens */}
        <div className="overflow-x-auto">
          <div className="min-w-[420px] sm:min-w-full">
            <div className="flex justify-between text-xs sm:text-sm mb-4 sm:mb-6 px-1">
              {SCALE.map((v, i) => (
                <div key={i} className="flex items-center gap-2">
                  <img src={EyeIcon} className="w-3.5 h-3.5 sm:w-4 sm:h-4" alt="views" />
                  <span>{v}</span>
                </div>
              ))}
            </div>

            {/* line */}
            <div className="relative p-0 m-0">
              {/* base line */}
              <div
                className="absolute top-4 h-[2px] bg-white/30"
                style={{
                  left: "16px",
                  right: "16px",
                }}
              />

              {/* progress */}
              <div
                className="absolute top-4 h-[2px] bg-white transition-all duration-700"
                style={{
                  left: "16px",
                  width: `calc(${progress}% - 16px)`,
                }}
              />
              {/* circles */}
              <div className="flex justify-between relative mt-2">
                {SCALE.map((v, i) => {
                  const done = views >= v;
                  const isActive = !done && (i === 0 || views >= SCALE[i - 1]);

                  return (
                    <div key={i} className="flex flex-col items-center px-1">
                      {/* circle sizes responsive */}
                      {/* DONE */}
                      {done && (
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-white text-purple-600
                                        flex items-center justify-center shadow-lg shadow-white/30">
                          ✓
                        </div>
                      )}

                      {/* ACTIVE */}
                      {!done && isActive && (
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-white
                                        flex items-center justify-center bg-white/10">
                          <div className="w-2 h-2 bg-white rounded-full" />
                        </div>
                      )}

                      {/* INACTIVE */}
                      {!done && !isActive && (
                        <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border-2 border-white/30 bg-transparent" />
                      )}

                      {/* amount if exists */}
                      <div className="mt-2 text-xs sm:text-sm font-semibold">
                        {amountMap[v] ? `₹${amountMap[v]}` : "\u00A0"}
                        {/* non-breaking space ensures consistent spacing */}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------- MAIN COMPONENT (responsive layout) ---------- */
const PricingCharts = ({ campaign, getPlatformIcon, onApply }) => {
  const formatted = campaign?.pricing_tiers?.formatted;
  const platforms = campaign?.platforms || [];

  // default to first platform id (handle empty array)
  const [selectedPlatform, setSelectedPlatform] = useState(platforms[0]?.id ?? null);

  const getPlatformBg = (name) => {
    if (!name) return "";

    const n = name.toLowerCase();

    if (n.includes("instagram"))
      return "bg-gradient-to-r from-pink-500 via-red-500 to-yellow-500 text-white border-transparent";

    if (n.includes("facebook"))
      return "bg-[#1877F2] text-white border-transparent";

    if (n.includes("youtube"))
      return "bg-[#FF0000] text-white border-transparent";

    if (n.includes("twitter") || n.includes("x"))
      return "bg-black text-white border-transparent";

    return "bg-[#F3ECFF] border-[#373737]";
  };

  /* group by platform (flat formatted keys) */
  const platformLanguages = useMemo(() => {
    if (!formatted || selectedPlatform == null) return [];

    return Object.values(formatted).filter(
      (item) => item.platform?.id === selectedPlatform
    );
  }, [formatted, selectedPlatform]);

  if (!formatted) return null;

  return (
    <div className="space-y-4">
      {/* platform tabs */}
      <div className="flex gap-2 flex-wrap">
        {platforms.map((p) => {
          const localIcon = getPlatformIcon?.(p.name);

          return (
            <button
              key={p.id}
              onClick={() => setSelectedPlatform(p.id)}
              className={`
              flex items-center gap-2 px-3 py-2 rounded-lg border transition text-sm
              ${selectedPlatform === p.id
                  ? getPlatformBg(p.name)
                  : "border-gray-200 bg-white hover:bg-gray-50"
                }
            `}
            >
              <img
                src={p.icon_url || localIcon}
                onError={(e) => localIcon && (e.currentTarget.src = localIcon)}
                className="w-5 h-5"
                alt={p.name}
              />
              <span className="text-sm font-medium">{p.name}</span>
            </button>
          );
        })}
      </div>

      {/* languages list */}
      <div className="space-y-4">
        {platformLanguages.map((item, idx) => (
          <div key={idx} className="bg-white rounded-xl p-1 sm:p-2">
            {/* row layout: chart + apply button on md+, stacked on mobile */}
            <div className="flex flex-col md:flex-row md:items-center md:gap-2">
              {/* left: language + chart (flex-grow) */}
              <div className="flex-1">
                <div className="flex justify-between items-center mb-2">
                  <div className="font-semibold text-black mb-3 text-[18px]">
                    {item.language?.name}
                  </div>

                  {/* right: apply button */}
                  <div className="mt-3 md:mt-0 md:flex md:flex-col md:justify-center">
                    <button
                      onClick={() => onApply?.(item.platform.id, item.language.id)}
                      className="w-full md:w-auto bg-[#2B0A66] text-white px-5 py-2 rounded-lg text-sm
                             hover:bg-[#240749] transition"
                    >
                      Apply
                    </button>
                  </div>
               </div>

                <PricingBar
                  tiers={item.tiers}
                  currentViews={item.currentViews ?? 0} // pass your views if available on item
                />
              </div>

            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PricingCharts;