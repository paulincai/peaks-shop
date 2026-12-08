"use client";

import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

import { availableSizes } from "lib/products/availability";

// Lists only the sizes with stock so an out-of-stock size can never be picked
// from the POS. The count shown is the current available quantity.
export default function SizePicker({ product, onPick, onClose }) {
  const open = Boolean(product);
  const sizes = product ? availableSizes(product) : [];

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>{product?.name || "Choose a size"}</DialogTitle>

      <DialogContent>
        {sizes.length === 0 ? (
          <Typography color="text.secondary">
            This product has no sizes in stock.
          </Typography>
        ) : (
          <Stack direction="row" flexWrap="wrap" gap={1} sx={{ pt: 1 }}>
            {sizes.map((entry) => (
              <Button
                key={entry.size}
                variant="outlined"
                onClick={() => onPick(entry.size)}
              >
                {entry.size} ({entry.stock})
              </Button>
            ))}
          </Stack>
        )}
      </DialogContent>

      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
      </DialogActions>
    </Dialog>
  );
}
