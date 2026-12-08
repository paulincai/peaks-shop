import Typography from "@mui/material/Typography";

// Renders the product's own description instead of the template's static demo
// specification block. Hidden when the product has no description.
export default function ProductDescription({ description }) {
  if (!description) return null;

  return (
    <div>
      <Typography variant="h3" sx={{ mb: 2 }}>
        Description:
      </Typography>

      <Typography variant="body1" sx={{ whiteSpace: "pre-line" }}>
        {description}
      </Typography>
    </div>
  );
}
