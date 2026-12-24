import Link from "next/link";
import { CS2DOIcon } from "@/components/CS2DOLogo";

interface SiteFooterProps {
  maxWidthClass?: string;
  className?: string;
  showLinks?: boolean;
}

export function SiteFooter({
  maxWidthClass = "max-w-5xl",
  className = "",
  showLinks = true,
}: SiteFooterProps) {
  return (
    <footer
      aria-label="CS2DO site credit"
      className={`w-full pt-28 pb-12 sm:pt-36 sm:pb-14 ${className}`}
    >
      <div className={`mx-auto ${maxWidthClass} px-4 sm:px-8`}>
        <div className="border-t border-hairline pt-10 text-center sm:pt-12">
          <CS2DOIcon className="mx-auto h-14 w-14 sm:h-16 sm:w-16" />
          <p className="font-serif-display mt-3 text-[22px] font-bold tracking-[-0.02em] text-ink sm:text-[26px]">
            CS2DO
          </p>
          <p className="mt-1.5 text-[13px] text-ink-muted">
            University of the Philippines Manila · BS Computer Science
          </p>
          <p className="mt-1 text-[11.5px] text-ink-muted/80">
            Student-maintained · Not officially affiliated with UP Manila
          </p>
          {showLinks && (
            <nav
              aria-label="Footer links"
              className="mt-5 flex items-center justify-center gap-3.5 text-[12.5px] text-ink-muted"
            >
              <Link
                href="/about#about"
                className="transition-colors hover:text-ink"
              >
                About
              </Link>
              <span aria-hidden="true" className="text-ink-muted/45">
                ·
              </span>
              <Link
                href="/about#privacy"
                className="transition-colors hover:text-ink"
              >
                Privacy
              </Link>
              <span aria-hidden="true" className="text-ink-muted/45">
                ·
              </span>
              <Link
                href="/about#terms"
                className="transition-colors hover:text-ink"
              >
                Terms
              </Link>
            </nav>
          )}
        </div>
      </div>
    </footer>
  );
}
