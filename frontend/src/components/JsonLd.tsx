/* Structured data for search engines (schema.org), as a <script type="application/ld+json">. */
export default function JsonLd({ data }: { data: Record<string, unknown> }) {
  // "<" is escaped so text from the admin can never close the script tag
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
