import React from "react";

const ProfileProgressCircle = ({ progress = 0, image, onEditClick }) => {
  // Clamp progress between 0–100
  const safeProgress = Math.min(100, Math.max(0, progress));

  // Geometry (single source of truth for sizes)
  const SIZE = 200;
  const VIEW = 200;
  const CENTER = 100;
  const RADIUS = 85;
  const VISIBLE_ANGLE = 300;
  const START_ANGLE = 120;
  // border is included via boxSizing so IMAGE_SIZE is the final footprint
  const IMAGE_SIZE = 160;
  const IMAGE_BORDER = 10;

  const circumference = 2 * Math.PI * RADIUS;
  const arcLength = (VISIBLE_ANGLE / 360) * circumference;
  const dashOffset = arcLength - (arcLength * safeProgress) / 100;

  // polar coordinate helper for the gap masks
  const polar = (angle) => {
    const rad = (angle * Math.PI) / 180;
    return {
      x: CENTER + Math.cos(rad) * RADIUS,
      y: CENTER + Math.sin(rad) * RADIUS
    };
  };

  const startPoint = polar(START_ANGLE);
  const endPoint = polar(START_ANGLE + VISIBLE_ANGLE);

  const toPercent = (v) => `${(v / VIEW) * 100}%`;

  return (
    <div
      className="relative flex justify-center items-center"
      style={{
        width: SIZE,
        height: SIZE,
        // allow the pill to sit outside the container slightly
        overflow: "visible"
      }}
    >
      {/* SVG ring - placed first so it's visually behind other elements */}
      <svg
        width={SIZE}
        height={SIZE}
        viewBox={`0 0 ${VIEW} ${VIEW}`}
        className="absolute"
        style={{ zIndex: 1, pointerEvents: "none" }}
      >
        {/* Background arc */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="#E5E5E5"
          strokeWidth="10"
          strokeDasharray={`${arcLength} ${circumference}`}
          transform={`rotate(${START_ANGLE} ${CENTER} ${CENTER})`}
        />

        {/* Progress arc */}
        <circle
          cx={CENTER}
          cy={CENTER}
          r={RADIUS}
          fill="none"
          stroke="#6B5CFF"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={dashOffset}
          transform={`rotate(${START_ANGLE} ${CENTER} ${CENTER})`}
          style={{
            transition: "stroke-dashoffset 600ms ease",
            zIndex: 2
          }}
        />
      </svg>

      {/* Mask dots at arc ends (behind image) */}
      {[startPoint, endPoint].map((p, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: toPercent(p.x),
            top: toPercent(p.y),
            width: 22,
            height: 22,
            backgroundColor: "#F8F8F8",
            borderRadius: "50%",
            transform: "translate(-50%, -50%)",
            // keep masks behind the image but above the SVG if needed
            zIndex: 3,
            boxShadow: "none",
            pointerEvents: "none"
          }}
        />
      ))}

      {/* Profile image */}
      <div
        className="absolute rounded-full overflow-hidden"
        style={{
          width: IMAGE_SIZE,
          height: IMAGE_SIZE,
          border: `${IMAGE_BORDER}px solid #fff`,
          zIndex: 5,
          left: "50%",
          top: "50%",
          transform: "translate(-50%, -50%)"
        }}
      >
        <img
          src={image}
          alt="profile"
          className="w-fit"
        />
      </div>

      {/* Edit button (above image) */}
      {onEditClick && (
        <button
          type="button"
          onClick={onEditClick}
          aria-label="Edit profile"
          className="absolute flex items-center justify-center
                    rounded-full bg-white shadow-md border border-gray-200
                    hover:bg-gray-50 transition"
          style={{
            width: 36,
            height: 36,
            right: 20,
            bottom: 28,
            zIndex: 30
          }}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#444"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 20h9" />
            <path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4 12.5-12.5z" />
          </svg>
        </button>
      )}

      {/* Percentage pill (on top of everything) */}
      <div
        className="absolute px-4 py-2 rounded-full text-white font-bold"
        style={{
          backgroundColor: "#6B5CFF",
          bottom: "-12px",
          left: "50%",
          transform: "translateX(-50%)",
          zIndex: 40,
          fontSize: 18,
          minWidth: 90,
          textAlign: "center",
          boxShadow: "0 6px 18px rgba(107,92,255,0.12)"
        }}
      >
        {safeProgress}%
      </div>
    </div>
  );
};

export default ProfileProgressCircle;