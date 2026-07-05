import React, { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Star } from "lucide-react";

dayjs.extend(relativeTime);

const BASE_URL = "http://localhost:5000/uploads/profile/";

function InfluencerCarousel({ reviews = [], intervalMs = 5000 }) {
  const stableReviews = useMemo(
    () => (Array.isArray(reviews) ? reviews : []),
    [reviews]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const prevIndexRef = useRef(null);
  const [isVisible, setIsVisible] = useState(true);
  const timerRef = useRef(null);
  const fadeDuration = 600;

  const pickRandomIndex = (exclude) => {
    if (stableReviews.length <= 1) return 0;
    let i = Math.floor(Math.random() * stableReviews.length);
    while (i === exclude) i = Math.floor(Math.random() * stableReviews.length);
    return i;
  };

  const showNext = () => {
    setIsVisible(false);
    setTimeout(() => {
      const next = pickRandomIndex(prevIndexRef.current);
      prevIndexRef.current = next;
      setCurrentIndex(next);
      setIsVisible(true);
    }, fadeDuration);
  };

  useEffect(() => {
    if (!stableReviews.length) return;

    const initial = pickRandomIndex(null);
    prevIndexRef.current = initial;
    setCurrentIndex(initial);

    timerRef.current = setInterval(showNext, intervalMs);
    return () => clearInterval(timerRef.current);
  }, [stableReviews.length, intervalMs]);

  const current = stableReviews[currentIndex];
  if (!current) return null;

  const reviewer = current.reviewer || {};
  const reviewedUser = current.reviewed_user || {};

  const profileImage = reviewedUser.profile
    ? BASE_URL + reviewedUser.profile
    : "https://images.unsplash.com/photo-1506277886164-e25aa3f4ef7f?w=900";

  const earnings = reviewedUser.total_earnings || 0;
  const platforms = reviewedUser.platforms_linked?.join(", ") || "—";
  const content = reviewedUser.content_preferences?.join(", ") || "—";

  return (
    <div className="w-[1200px] h-[594px] bg-[#f2f0fe] rounded-[24px] p-[6px] flex flex-row gap-[12px]">

      {/* LEFT IMAGE */}
      <div className="w-full md:w-1/2 h-[300px] md:h-auto bg-white rounded-[12px] relative overflow-hidden">
        <img
          src={profileImage}
          alt={reviewedUser.name}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ${
            isVisible ? "opacity-100" : "opacity-0"
          }`}
        />
      </div>

      {/* RIGHT SIDE */}
      <div className="flex flex-col gap-[28px] w-[260px] h-full shrink-0">

        {/* PROFILE CARD */}
        <div className="w-full h-[220px] bg-white rounded-[12px] p-4 flex flex-col">

          <div
            className={`transition-opacity duration-700 ${
              isVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <h3 className="font-semibold text-[24px] text-black leading-none">
              {reviewedUser.name || "Creator"}
            </h3>

            <span className="text-[9px] opacity-60 mt-1">
              Total Earnings
            </span>

            <div className="flex items-center gap-2 mt-1">
              <span className="text-[24px] font-bold text-[#00A63E]">
                ${earnings}
              </span>
            </div>

            {/* Platforms */}
            <div className="mt-1">
              <span className="text-[10px] opacity-60 block">Platforms</span>
              <span className="text-[12px]">{platforms}</span>
            </div>

            {/* Content */}
            <div className="mt-1">
              <span className="text-[10px] opacity-60 block">
                Content Category
              </span>
              <span className="text-[12px]">{content}</span>
            </div>
          </div>
        </div>

        {/* REVIEW CARD */}
        <div className="w-full h-[338px] bg-white rounded-[12px] p-4 flex flex-col relative overflow-hidden">

          <div
            className={`transition-opacity duration-700 flex flex-col h-full ${
              isVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            {/* STARS */}
            <div className="flex gap-1 mb-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={14}
                  className={
                    i < current.star
                      ? "text-[#FCC800] fill-[#FCC800] stroke-none"
                      : "text-gray-300"
                  }
                />
              ))}
            </div>

            {/* TEXT */}
            <p className="text-[13px] leading-[20px] text-black mb-auto whitespace-pre-line">
              {current.description}
            </p>

            {/* TIME */}
            <span className="text-[11px] text-black/60 mt-4">
              {current.time}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default InfluencerCarousel;