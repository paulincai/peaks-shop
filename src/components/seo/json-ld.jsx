// Renders one JSON-LD document. The serialized payload is escaped so a product
// name or description containing "</script>" cannot break out of the tag.
export default function JsonLd({ id, data }) {
  if (!data) return null;

  const json = JSON.stringify(data).replace(/</g, "\\u003c");

  return (
    <script
      id={id}
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: json }}
    />
  );
}
