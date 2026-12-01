/** Top-of-page brand on the public check-in screens: the company's own logo, or its name until it uploads one. */
export default function CompanyBrand({ name, logoUrl }: { name?: string | null; logoUrl?: string | null }) {
  const label = name?.trim() ?? "";
  if (!logoUrl && !label) return <div className="checkin-top-brand" aria-hidden="true" />;
  return (
    <div className="checkin-top-brand">
      {logoUrl
        ? <img className="checkin-logo company-logo" src={logoUrl} alt={label || "Company logo"} />
        : <span className="company-wordmark">{label}</span>}
    </div>
  );
}
