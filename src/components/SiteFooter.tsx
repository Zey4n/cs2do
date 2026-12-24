import Link from "next/link";
import { CS2DOIcon } from "@/components/CS2DOLogo";

interface SiteFooterProps {
  maxWidthClass?: string;
  className?: string;
}

export function SiteFooter({
  maxWidthClass = "max-w-5xl",
  className = "",
}: SiteFooterProps) {
  return (
    <footer
      aria-label="CS2DO site credit"
      className={`w-full pt-28 pb-12 sm:pt-36 sm:pb-14 ${className}`}
    >
      <div className={`mx-auto ${maxWidthClass} px-4 sm:px-8`}>
        <div className="border-t border-hairline pt-9 text-center sm:pt-10">
          <CS2DOIcon className="mx-auto h-9 w-9" />
          <p className="font-serif-display mt-3 text-[16px] font-semibold tracking-tight text-ink">
            CS2DO
          </p>
          <p className="mt-1 text-[12.5px] text-ink-muted">
            University of the Philippines Manila · BS Computer Science
          </p>
          <p className="mt-1 text-[11.5px] text-ink-muted/80">
            Student-maintained · Not officially affiliated with UP Manila
          </p>
          <nav
            aria-label="Footer links"
            className="mt-4 flex items-center justify-center gap-4 text-[12px] text-ink-muted"
          >
            <Link
              href="/about#about"
              className="transition-colors hover:text-ink"
            >
              About
            </Link>
            <span aria-hidden="true" className="text-hairline-strong">
              ·
            </span>
            <Link
              href="/about#privacy"
              className="transition-colors hover:text-ink"
            >
              Privacy
            </Link>
            <span aria-hidden="true" className="text-hairline-strong">
              ·
            </span>
            <Link
              href="/about#terms"
              className="transition-colors hover:text-ink"
            >
              Terms
            </Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
