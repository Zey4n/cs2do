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
          backgroundColor: "#F4EDE1",
          fontFamily: "sans-serif",
          color: "#101828",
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
              <div
                style={{
                  width: "56px",
                  height: "56px",
                  borderRadius: "14px",
                  backgroundColor: "#7B1113",
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "22px",
                  fontWeight: 700,
                }}
              >
                CS
              </div>
              <span
                style={{
                  fontSize: "26px",
                  fontWeight: 800,
                  letterSpacing: "-0.02em",
                  color: "#101828",
                }}
              >
                CS2DO
              </span>
            </div>

            <div
              style={{
                display: "flex",
                backgroundColor: "#FAF5EB",
                border: "1.5px solid #E2D9C8",
                borderRadius: "999px",
                padding: "10px 22px",
                fontSize: "18px",
                fontWeight: 600,
                color: "#475467",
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
                color: "#101828",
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
                color: "#475467",
              }}
            >
              Shared exams, deadlines, and calendar for StatComp &amp; HI.
            </div>
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid #E2D9C8",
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

            <span
              style={{
                fontSize: "20px",
                fontWeight: 500,
                color: "#667085",
              }}
            >
              StatComp · Health Informatics
            </span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
