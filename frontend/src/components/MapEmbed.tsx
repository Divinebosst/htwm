/* A Google map of an address, loaded only when scrolled near (no API key needed). */
export default function MapEmbed({ address, title }: { address: string; title: string }) {
  if (!address.trim()) return null;
  const q = encodeURIComponent(address.replace(/\s+/g, " ").trim());
  return (
    <div className="map-embed">
      <iframe src={`https://maps.google.com/maps?q=${q}&z=15&output=embed`} title={title} loading="lazy"
        referrerPolicy="no-referrer-when-downgrade" />
    </div>
  );
}
