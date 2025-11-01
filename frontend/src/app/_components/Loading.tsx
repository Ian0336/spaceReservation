import React from "react";

type LoadingOverlayProps = {
  backdrop?: boolean;
  text?: string;
};

const LoadingOverlay: React.FC<LoadingOverlayProps> = ({
  backdrop = true,
  text = "Searching",
}) => {
  return (
    <div
      className={`fixed inset-0 z-[9999] flex items-center justify-center ${
        backdrop ? "bg-[color:var(--background)]/90 backdrop-blur-sm" : ""
      }`}
      role="status"
      aria-live="polite"
      aria-label={text}
    >
      {/* 地圖背景層 */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden w-full max-w-2xl h-1/2 mx-auto my-auto"
      >
        {/* 用多層 CSS gradient 模擬地圖格網/道路，整塊慢慢平移 */}
        <div className="absolute -inset-[10%] animate-map-pan motion-reduce:animate-none">
          <div
            className="w-full h-full"
            style={{
              backgroundColor: "color-mix(in srgb, var(--card) 95%, var(--muted))",
              backgroundImage: `
                /* 公園綠地 */
                radial-gradient(
                  ellipse 80px 60px at 20% 30%,
                  color-mix(in srgb, #10b981 15%, transparent) 0%,
                  transparent 70%
                ),
                radial-gradient(
                  circle 50px at 75% 70%,
                  color-mix(in srgb, #10b981 12%, transparent) 0%,
                  transparent 70%
                ),
                /* 建築物區塊 */
                repeating-linear-gradient(
                  45deg,
                  transparent 0 60px,
                  color-mix(in srgb, var(--muted-foreground) 8%, transparent) 60px 62px,
                  transparent 62px 120px
                ),
                repeating-linear-gradient(
                  135deg,
                  transparent 0 60px,
                  color-mix(in srgb, var(--muted-foreground) 8%, transparent) 60px 62px,
                  transparent 62px 120px
                ),
                /* 主要幹道（橫向） */
                linear-gradient(
                  0deg,
                  transparent 0 35%,
                  color-mix(in srgb, var(--accent) 60%, transparent) 35% 38%,
                  color-mix(in srgb, var(--accent) 80%, transparent) 38% 40%,
                  color-mix(in srgb, var(--accent) 60%, transparent) 40% 43%,
                  transparent 43% 100%
                ),
                /* 主要幹道（縱向） */
                linear-gradient(
                  90deg,
                  transparent 0 58%,
                  color-mix(in srgb, var(--accent) 60%, transparent) 58% 61%,
                  color-mix(in srgb, var(--accent) 80%, transparent) 61% 63%,
                  color-mix(in srgb, var(--accent) 60%, transparent) 63% 66%,
                  transparent 66% 100%
                ),
                /* 次要道路（斜向） */
                linear-gradient(
                  25deg,
                  transparent 0 65%,
                  color-mix(in srgb, var(--accent) 40%, transparent) 65% 66.5%,
                  transparent 66.5% 100%
                ),
                linear-gradient(
                  -30deg,
                  transparent 0 18%,
                  color-mix(in srgb, var(--accent) 35%, transparent) 18% 19.5%,
                  transparent 19.5% 100%
                ),
                /* 小街道（橫向） */
                linear-gradient(
                  0deg,
                  transparent 0 72%,
                  color-mix(in srgb, var(--border) 50%, transparent) 72% 73%,
                  transparent 73% 100%
                ),
                linear-gradient(
                  0deg,
                  transparent 0 18%,
                  color-mix(in srgb, var(--border) 50%, transparent) 18% 19%,
                  transparent 19% 100%
                ),
                /* 小街道（縱向） */
                linear-gradient(
                  90deg,
                  transparent 0 25%,
                  color-mix(in srgb, var(--border) 50%, transparent) 25% 26%,
                  transparent 26% 100%
                ),
                linear-gradient(
                  90deg,
                  transparent 0 82%,
                  color-mix(in srgb, var(--border) 50%, transparent) 82% 83%,
                  transparent 83% 100%
                ),
                /* 細格線 */
                repeating-linear-gradient(
                  0deg,
                  color-mix(in srgb, var(--border) 20%, transparent) 0 0.5px,
                  transparent 0.5px 30px
                ),
                repeating-linear-gradient(
                  90deg,
                  color-mix(in srgb, var(--border) 20%, transparent) 0 0.5px,
                  transparent 0.5px 30px
                )
              `,
              backgroundSize: `
                100% 100%,
                100% 100%,
                120px 120px,
                120px 120px,
                100% 100%,
                100% 100%,
                100% 100%,
                100% 100%,
                100% 100%,
                100% 100%,
                100% 100%,
                100% 100%,
                30px 30px,
                30px 30px
              `,
              backgroundPosition: "0 0",
              opacity: 0.85,
              filter: "saturate(0.8) contrast(1.05)",
            }}
          />
        </div>
      </div>

      {/* 前景：放大鏡 + 文案 */}
      <div className="relative flex flex-col items-center gap-4">
        {/* 放大鏡：左右擺動 + 輕微傾斜 */}
        <div className="relative w-28 h-28 sm:w-32 sm:h-32">
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="motion-reduce:animate-none animate-search-sway">
              <div className="motion-reduce:animate-none animate-search-tilt">
                {/* 鏡身 */}
                <svg
                  className="w-28 h-28 sm:w-32 sm:h-32"
                  viewBox="0 0 100 100"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                  aria-hidden="true"
                >
                  {/* 鏡框 */}
                  <circle
                    cx="45"
                    cy="45"
                    r="26"
                    stroke="currentColor"
                    style={{ color: "var(--primary)" }}
                    strokeWidth="6"
                  />
                  {/* 鏡面（把地圖內容做一點遮罩感） */}
                  <circle
                    cx="45"
                    cy="45"
                    r="23"
                    fill="currentColor"
                    style={{ color: "var(--card)" }}
                    opacity="0.7"
                  />
                  {/* 掃描光帶（水平滑過鏡面） */}
                  <g clipPath="url(#lensClip)">
                    <rect x="22" y="22" width="46" height="46" fill="transparent" />
                    <rect
                      x="22"
                      y="22"
                      width="46"
                      height="46"
                      className="animate-sweep-move motion-reduce:animate-none"
                      fill="url(#sweep)"
                      style={{ mixBlendMode: "soft-light" }}
                    />
                  </g>

                  {/* 把手 */}
                  <g transform="translate(60,60) rotate(45)">
                    <rect
                      x="0"
                      y="0"
                      width="26"
                      height="8"
                      rx="4"
                      fill="currentColor"
                      style={{ color: "var(--primary)" }}
                    />
                  </g>

                  {/* 定義：鏡面裁切 & 掃描漸層 */}
                  <defs>
                    <clipPath id="lensClip">
                      <circle cx="45" cy="45" r="23" />
                    </clipPath>
                    <linearGradient id="sweep" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="var(--accent)" stopOpacity="0" />
                      <stop offset="40%" stopColor="var(--accent)" stopOpacity="0.35" />
                      <stop offset="60%" stopColor="var(--accent)" stopOpacity="0.6" />
                      <stop offset="100%" stopColor="var(--accent)" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
            </div>
          </div>

          {/* 鏡面外的柔光 */}
          {/* <div className="absolute inset-0 rounded-full ring-4 ring-[color:var(--primary)]/10 shadow-[var(--shadow-sm)]" /> */}
        </div>

        {/* 文字 + 跳動點點 */}
        <div className="flex justify-center items-center gap-2 text-sm sm:text-base text-[color:var(--foreground)]">
          <span>{text}</span>
          <span className="flex gap-1">
            <span
              className="w-1.5 h-1.5 rounded-full animate-search-blink"
              style={{
                background:
                  "color-mix(in srgb, var(--primary) 80%, transparent)",
              }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full animate-search-blink [animation-delay:0.2s]"
              style={{
                background:
                  "color-mix(in srgb, var(--primary) 80%, transparent)",
              }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full animate-search-blink [animation-delay:0.4s]"
              style={{
                background:
                  "color-mix(in srgb, var(--primary) 80%, transparent)",
              }}
            />
          </span>
        </div>
      </div>

      {/* <span className="sr-only flex items-center justify-center">Loading</span> */}
    </div>
  );
};

export default LoadingOverlay;
