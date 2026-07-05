import React, { useEffect, useMemo, useRef, useState } from "react";
import dayjs from "dayjs";
import relativeTime from "dayjs/plugin/relativeTime";
import { Star } from "lucide-react";

dayjs.extend(relativeTime);

const BASE_URL = "http://localhost:5000/uploads/profile/"; // change to your image base url

function ReviewerCarousel({ reviews = [], intervalMs = 5000 }) {
  const stableReviews = useMemo(() => (Array.isArray(reviews) ? reviews : []), [reviews]);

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

  // ---- MAP YOUR STRUCTURE ----
  const reviewer = current.reviewer || {};
  const reviewedUser = current.reviewed_user || {};  

  const reviewerImage = reviewer.profile
    ? BASE_URL + reviewer.profile
    : "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=900";

  const companyImage = reviewedUser.profile
    ? BASE_URL + reviewedUser.profile
    : "https://images.unsplash.com/photo-1620075225255-8c2051b6c015?w=900";

  return (
    <div className="w-[800px] h-[594px] bg-[#f2f0fe] rounded-[24px] p-[5px] flex flex-row gap-[12px]">
      
      {/* LEFT IMAGE */}
      <div className="w-full md:w-1/2 h-[300px] md:h-auto bg-white rounded-[12px] relative overflow-hidden">
        <img
          src={companyImage}
          alt={reviewedUser.name}
          className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
        />
      </div>

      {/* RIGHT SIDE */}
      <div className="flex flex-col gap-[22px] w-[260px] h-full shrink-0">
        
        {/* REVIEWED USER CARD */}
        <div className="w-full h-[220px] bg-white rounded-[12px] p-4 flex flex-col gap-3">
          <div className="flex flex-col gap-3">
            <div className="w-10 h-10 rounded-full bg-[#0F3D3E] flex items-center justify-center">
              <span className="text-white text-xs font-bold">
                {reviewedUser.name?.slice(0, 2) || "U"}
              </span>
            </div>

            <div className="flex flex-col gap-[2px]">
              <h3 className="font-semibold text-[14px] text-black">
                {reviewedUser.name || "User"}
              </h3>
              <div className="text-[9px] text-black/60">
                Reviewed Creator
              </div>
            </div>
          </div>

          <div className="w-full bg-[#F6F6F6] rounded-[4px] p-3 mt-auto">
            <p className="text-[10px] text-black">
              Creator on our platform receiving reviews from clients.
            </p>
          </div>
        </div>

        {/* REVIEW CARD */}
        <div className="w-full h-[338px] bg-white rounded-[12px] p-4 flex flex-col relative overflow-hidden">
          
          <div
            className={`transition-opacity duration-700 flex flex-col h-full ${
              isVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <div className="flex flex-col mb-2">
              <h3 className="font-semibold text-[15px] text-black">
                {reviewer.name || "Anonymous"}
              </h3>
              <p className="text-[12px] text-black/60">
                {current.title}
              </p>
            </div>

            <div className="flex gap-1 mb-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  size={14}
                  className={`${
                    i < current.star
                      ? "text-[#FCC800] fill-[#FCC800] stroke-none"
                      : "text-gray-300"
                  }`}
                />
              ))}
            </div>

            <p className="text-[13px] leading-[20px] text-black mb-auto">
              {current.description}
            </p>

            <span className="text-[11px] text-black/60 mt-4">
              {current.time}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ReviewerCarousel;