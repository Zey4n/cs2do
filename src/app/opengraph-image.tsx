import { ImageResponse } from "next/og";
import {
  CS2DO_DEFAULT_LOGO_COLORS,
  CS2DO_LOCKUP_PATHS,
  CS2DO_LOCKUP_VIEWBOX,
} from "@/lib/brand/cs2do-logo-paths";

export const alt = "CS2DO — UPM BSCS Shared Calendar & Deadlines";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  const { primary, accent, ink } = CS2DO_DEFAULT_LOGO_COLORS;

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
            padding: "56px 88px 52px",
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
                fontSize: "20px",
                fontWeight: 600,
                color: "#5A626A",
              }}
            >
              UP Manila · BS Computer Science
            </div>

            <div
              style={{
                display: "flex",
                backgroundColor: "#FFFFFF",
                border: "1.5px solid #E1DDD3",
                borderRadius: "6px",
                padding: "9px 20px",
                fontSize: "18px",
                fontWeight: 600,
                color: "#5A626A",
              }}
            >
              2nd Sem AY 2026–2027
            </div>
          </div>

          {/* Center Hero */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "24px",
            }}
          >
            <svg
              width="740"
              height="172"
              viewBox={CS2DO_LOCKUP_VIEWBOX}
              fill="none"
            >
              {CS2DO_LOCKUP_PATHS.braces.map((d, index) => (
                <path key={`brace-${index}`} d={d} fill={primary} />
              ))}
              <path d={CS2DO_LOCKUP_PATHS.checkNodes} fill={accent} />
              {CS2DO_LOCKUP_PATHS.cs.map((d, index) => (
                <path
                  key={`cs-${index}`}
                  d={d}
                  fill={ink}
                  fillRule="evenodd"
                  clipRule="evenodd"
                />
              ))}
              <path d={CS2DO_LOCKUP_PATHS.two} fill={primary} />
              {CS2DO_LOCKUP_PATHS.doLetters.map((d, index) => (
                <path
                  key={`do-${index}`}
                  d={d}
                  fill={ink}
                  fillRule="evenodd"
                  clipRule="evenodd"
                />
              ))}
              {CS2DO_LOCKUP_PATHS.pixels.map((pixel, index) => (
                <rect
                  key={`pixel-${index}`}
                  x={pixel.x}
                  y={pixel.y}
                  width={pixel.width}
                  height={pixel.height}
                  fill={accent}
                />
              ))}
            </svg>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "8px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: "34px",
                  fontWeight: 600,
                  letterSpacing: "-0.02em",
                  color: "#171B1F",
                }}
              >
                UPM BSCS Shared Calendar &amp; Deadlines
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "24px",
                  fontWeight: 500,
                  lineHeight: 1.4,
                  color: "#5A626A",
                }}
              >
                Health Informatics &amp; Statistical Computing
              </div>
            </div>
          </div>

          {/* Bottom Bar */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1.5px solid #E1DDD3",
              paddingTop: "24px",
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

            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <div
                style={{
                  width: "10px",
                  height: "10px",
                  borderRadius: "999px",
                  backgroundColor: "#0F5132",
                  display: "flex",
                }}
              />
              <span
                style={{
                  fontSize: "20px",
                  fontWeight: 600,
                  color: "#5A626A",
                }}
              >
                Live PHT Schedule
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
