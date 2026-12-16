import { ImageResponse } from "next/og";

export const alt = "BSCS | To-Dos";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#F8F6F1",
          fontFamily: "sans-serif",
          color: "#171B1F",
        }}
      >
        {/* Top UP Maroon Accent Strip */}
        <div
          style={{
            width: "1200px",
            height: "10px",
            backgroundColor: "#7B1113",
            display: "flex",
          }}
        />

        {/* Inner Frame */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "68px 88px 60px",
          }}
        >
          {/* Top Row */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "16px",
              }}
            >
              <svg
                width="56"
                height="56"
                viewBox="0 0 64 64"
                fill="none"
              >
                <rect x="5" y="10" width="46" height="44" rx="8" fill="#7B1113" />
                <rect x="9.5" y="23" width="37" height="26.5" rx="3" fill="#FFFFFF" />
                <rect x="13.5" y="3" width="9" height="14" rx="4.5" fill="#F8F6F1" />
                <rect x="15.5" y="4.5" width="5" height="11" rx="2.5" fill="#7B1113" />
                <rect x="33.5" y="3" width="9" height="14" rx="4.5" fill="#F8F6F1" />
                <rect x="35.5" y="4.5" width="5" height="11" rx="2.5" fill="#7B1113" />
                <rect x="14.5" y="28" width="7" height="7" rx="1.6" fill="#C9C1B3" />
                <rect x="24.5" y="28" width="7" height="7" rx="1.6" fill="#C9C1B3" />
                <rect x="14.5" y="37.5" width="7" height="7" rx="1.6" fill="#C9C1B3" />
                <rect x="24.5" y="37.5" width="7" height="7" rx="1.6" fill="#C9C1B3" />
                <circle cx="46" cy="46" r="15.5" fill="#F8F6F1" />
                <circle cx="46" cy="46" r="13" fill="#7B1113" />
                <path
                  d="M40.5 46.2 L44.3 50 L52 42.3"
                  stroke="#FFFFFF"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  fontSize: "34px",
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "#1D1D24",
                }}
              >
                <span>CS</span>
                <span style={{ color: "#7B1113" }}>2</span>
                <span>DO</span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                backgroundColor: "#FFFFFF",
                border: "1.5px solid #E1DDD3",
                borderRadius: "6px",
                padding: "10px 22px",
                fontSize: "18px",
                fontWeight: 600,
                color: "#5A626A",
              }}
            >
              UP Manila · 2nd Sem AY 2026–2027
            </div>
          </div>

          {/* Center Hero */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "22px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "24px",
                fontSize: "88px",
                fontWeight: 800,
                letterSpacing: "-0.04em",
                lineHeight: 1.05,
                color: "#171B1F",
              }}
            >
              <span>BSCS</span>
              <span
                style={{
                  color: "#7B1113",
                  fontWeight: 300,
                }}
              >
                |
              </span>
              <span>To-Dos</span>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "28px",
                fontWeight: 500,
                lineHeight: 1.4,
                maxWidth: "960px",
                color: "#5A626A",
              }}
            >
              Shared calendar &amp; deadlines for Health Informatics and
              Statistical Computing.
            </div>
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              borderTop: "1.5px solid #E1DDD3",
              paddingTop: "26px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "12px",
              }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "999px",
                  backgroundColor: "#7B1113",
                  display: "flex",
                }}
              />
              <span
                style={{
                  fontSize: "22px",
                  fontWeight: 700,
                  color: "#7B1113",
                }}
              >
                cs2do.vercel.app
              </span>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
