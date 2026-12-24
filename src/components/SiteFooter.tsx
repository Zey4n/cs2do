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
        </div>
      </div>
    </footer>
  );
}
