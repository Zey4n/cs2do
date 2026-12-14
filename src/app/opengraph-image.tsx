import { ImageResponse } from "next/og";

export const alt = "CS2DO — UP Manila BSCS Block Deadlines";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

const PREVIEW_ROWS = [
  {
    code: "CMSC 121",
    title: "Web Programming · Shared",
    tag: "Shared",
    color: "#7B1113",
    bg: "#FDF2F2",
  },
  {
    code: "CMSC 125",
    title: "Operating Systems · StatComp",
    tag: "StatComp",
    color: "#4338CA",
    bg: "#EEF2FF",
  },
  {
    code: "CMSC 127",
    title: "Database Systems · HI",
    tag: "HI",
    color: "#1D4ED8",
    bg: "#EFF6FF",
  },
  {
    code: "UPM",
    title: "2nd Sem AY 2026–2027 Calendar",
    tag: "Calendar",
    color: "#475467",
    bg: "#ECE4D5",
  },
];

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
            height: "12px",
            backgroundColor: "#7B1113",
            display: "flex",
          }}
        />

        {/* Main Content */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "56px 64px",
            gap: "48px",
          }}
        >
          {/* Left Column */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              width: "540px",
              gap: "22px",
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
                  width: "54px",
                  height: "54px",
                  borderRadius: "12px",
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
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                }}
              >
                <span
                  style={{
                    fontSize: "28px",
                    fontWeight: 800,
                    letterSpacing: "-0.02em",
                    color: "#101828",
                  }}
                >
                  CS2DO
                </span>
                <span
                  style={{
                    fontSize: "16px",
                    fontWeight: 500,
                    color: "#667085",
                  }}
                >
                  2nd Sem AY 2026–2027
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                fontSize: "52px",
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: "-0.03em",
                color: "#101828",
              }}
            >
              <span>UP Manila BSCS</span>
              <span>Block Deadlines</span>
            </div>

            <div
              style={{
                fontSize: "22px",
                lineHeight: 1.45,
                color: "#475467",
              }}
            >
              Shared calendar, list board, and GC digest for major subjects.
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "row",
                gap: "10px",
                marginTop: "4px",
              }}
            >
              {["My Subjects", "StatComp", "HI", "Copy for GC"].map((pill) => (
                <div
                  key={pill}
                  style={{
                    display: "flex",
                    backgroundColor: "#FAF5EB",
                    border: "1px solid #D3C7B4",
                    borderRadius: "8px",
                    padding: "8px 14px",
                    fontSize: "16px",
                    fontWeight: 600,
                    color: "#344054",
                  }}
                >
                  {pill}
                </div>
              ))}
            </div>
          </div>

          {/* Right Column: Miniature Board Card */}
          <div
            style={{
              width: "480px",
              display: "flex",
              flexDirection: "column",
              backgroundColor: "#FAF5EB",
              border: "2px solid #E2D9C8",
              borderRadius: "20px",
              padding: "24px",
              gap: "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderBottom: "1px solid #E2D9C8",
                paddingBottom: "14px",
              }}
            >
              <span
                style={{
                  fontSize: "18px",
                  fontWeight: 700,
                  color: "#101828",
                }}
              >
                Upcoming Board
              </span>
              <span
                style={{
                  fontSize: "14px",
                  fontWeight: 600,
                  color: "#7B1113",
                  backgroundColor: "#FDF2F2",
                  padding: "4px 10px",
                  borderRadius: "6px",
                }}
              >
                cs2do.vercel.app
              </span>
            </div>

            {PREVIEW_ROWS.map((row) => (
              <div
                key={row.code}
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  backgroundColor: "#F4EDE1",
                  border: "1px solid #E2D9C8",
                  borderRadius: "12px",
                  padding: "14px 16px",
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
                  <span
                    style={{
                      backgroundColor: row.bg,
                      color: row.color,
                      padding: "4px 10px",
                      borderRadius: "6px",
                      fontSize: "14px",
                      fontWeight: 700,
                    }}
                  >
                    {row.code}
                  </span>
                  <span
                    style={{
                      fontSize: "16px",
                      fontWeight: 600,
                      color: "#101828",
                    }}
                  >
                    {row.title}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
