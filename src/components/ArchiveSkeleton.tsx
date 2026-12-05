export function ArchiveSkeleton() {
  return (
    <div
      className="min-h-screen archive-page-canvas text-[#2B2A28]"
      role="status"
      aria-label="Loading archive"
    >
      <div className="pt-24 sm:pt-28 pb-12 archive-container">
        <div className="p-2.5 sm:p-3 soft-ivory-mat rounded-[28px] sm:rounded-[34px]">
          <div className="h-[540px] sm:h-[620px] lg:h-[min(78vh,740px)] rounded-[20px] sm:rounded-[24px] archival-shimmer-dark overflow-hidden" />
        </div>
      </div>

      <div className="archive-container py-16">
        <div className="h-9 w-52 archival-shimmer-light" />
        <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-3">
            <div className="aspect-[16/10] w-full archival-shimmer-light" />
            <div className="h-6 w-2/3 archival-shimmer-light" />
          </div>
          <div className="space-y-3">
            <div className="aspect-[4/5] w-full archival-shimmer-light" />
            <div className="h-6 w-3/4 archival-shimmer-light" />
          </div>
        </div>
      </div>
    </div>
  );
}
