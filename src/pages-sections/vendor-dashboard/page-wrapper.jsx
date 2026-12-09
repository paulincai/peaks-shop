import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

export default function PageWrapper({ children, title, action }) {
  return (
    <div className="pt-2 pb-2">
      <Stack
        direction="row"
        alignItems="center"
        justifyContent="space-between"
        spacing={2}
        sx={{ flexWrap: "wrap", rowGap: 1, mb: 2 }}
      >
        <Typography variant="h3">{title}</Typography>

        {action || null}
      </Stack>

      {children}
    </div>
  );
}
