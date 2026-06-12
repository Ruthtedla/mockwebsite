type BrandLogoProps = {
  variant?: "sidebar" | "statement" | "hero";
  className?: string;
};

const src = "/maleda-banner.png";

export function BrandLogo({ variant = "sidebar", className = "" }: BrandLogoProps) {
  if (variant === "hero") {
    return (
      <img
        src={src}
        alt="Maleda — Enjoy every last drop"
        className={`h-full w-full object-cover ${className}`}
      />
    );
  }

  if (variant === "statement") {
    return (
      <div className={`text-center ${className}`}>
        <div className="mx-auto h-20 max-w-sm overflow-hidden rounded-lg">
          <img src={src} alt="Maleda Dairy" className="h-full w-full object-cover" style={{ objectPosition: "12% 28%" }} />
        </div>
        <p className="mt-3 text-lg font-bold text-emerald-800">Maleda Dairy</p>
        <p className="text-sm text-stone-500">Natural &amp; Farm Fresh Milk</p>
        <p className="text-xs text-stone-400">maledamilk@gmail.com · +251 921 261 683</p>
      </div>
    );
  }

  return (
    <div className={`h-10 w-10 shrink-0 overflow-hidden rounded-lg ${className || ""}`}>
      <img src={src} alt="Maleda" className="h-full w-full object-cover" style={{ objectPosition: "8% 22%" }} />
    </div>
  );
}
