"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import Typography from "@mui/material/Typography";
import Tooltip from "@mui/material/Tooltip";

// MUI ICON COMPONENTS
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";

// GLOBAL CUSTOM COMPONENTS
import FlexBox from "components/flex-box/flex-box";
import BazaarSwitch from "components/BazaarSwitch";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";
import {
  isProductAvailable,
  normalizeSizes,
  totalStock,
} from "lib/products/availability";

// STYLED COMPONENTS
import {
  StyledTableRow,
  CategoryWrapper,
  StyledTableCell,
  StyledIconButton,
} from "../styles";

export default function VendorProductRow({ product, shopSlug }) {
  const router = useRouter();
  const [published, setPublished] = useState(product.published);
  const [busy, setBusy] = useState(false);

  const image = product.images?.[0];
  const available = isProductAvailable(product);
  const stock = totalStock(product);
  const sizeSummary = normalizeSizes(product)
    .map((item) => `${item.size}:${item.stock}`)
    .join(" · ");

  const togglePublished = async () => {
    const next = !published;
    setPublished(next);
    setBusy(true);

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ published: next }),
      });

      if (!response.ok) throw new Error("update_failed");

      router.refresh();
    } catch {
      setPublished(!next);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${product.name}"? This cannot be undone.`)) {
      return;
    }

    setBusy(true);

    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("delete_failed");

      router.refresh();
    } catch {
      setBusy(false);
    }
  };

  return (
    <StyledTableRow tabIndex={-1} role="checkbox">
      <StyledTableCell align="left">
        <FlexBox alignItems="center" gap={1.5}>
          <Avatar variant="rounded" src={image || undefined} alt={product.name}>
            {product.name?.charAt(0)?.toUpperCase()}
          </Avatar>

          <div>
            <Typography variant="h6">{product.name}</Typography>

            <Typography
              variant="body1"
              sx={{ fontSize: 13, color: "grey.600" }}
            >
              {product.slug}
            </Typography>
          </div>
        </FlexBox>
      </StyledTableCell>

      <StyledTableCell align="left">
        <CategoryWrapper>
          {(product.categories || []).join(", ") || "—"}
        </CategoryWrapper>
      </StyledTableCell>

      <StyledTableCell align="left">{currency(product.price)}</StyledTableCell>

      <StyledTableCell align="left">
        {available ? (
          <Box>
            <Typography variant="body1">{stock}</Typography>

            {sizeSummary ? (
              <Typography
                variant="body1"
                sx={{ fontSize: 12, color: "grey.600" }}
              >
                {sizeSummary}
              </Typography>
            ) : null}
          </Box>
        ) : (
          <Chip
            size="small"
            color="error"
            variant="outlined"
            label="Not available"
          />
        )}
      </StyledTableCell>

      <StyledTableCell align="left">
        <BazaarSwitch
          color="info"
          checked={published}
          disabled={busy}
          onChange={togglePublished}
        />
      </StyledTableCell>

      <StyledTableCell align="center">
        <Tooltip title="Edit">
          <Link href={`/vendor/${shopSlug}/products/${product.id}`}>
            <StyledIconButton>
              <Edit />
            </StyledIconButton>
          </Link>
        </Tooltip>

        <Tooltip title="Delete">
          <span>
            <StyledIconButton disabled={busy} onClick={handleDelete}>
              <Delete />
            </StyledIconButton>
          </span>
        </Tooltip>
      </StyledTableCell>
    </StyledTableRow>
  );
}
