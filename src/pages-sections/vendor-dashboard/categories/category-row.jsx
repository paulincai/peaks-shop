"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Avatar from "@mui/material/Avatar";

// MUI ICON COMPONENTS
import Edit from "@mui/icons-material/Edit";
import Delete from "@mui/icons-material/Delete";

// GLOBAL CUSTOM COMPONENT
import BazaarSwitch from "components/BazaarSwitch";

// STYLED COMPONENTS
import { StyledTableRow, CategoryWrapper, StyledTableCell, StyledIconButton } from "../styles";


// ========================================================================


// ========================================================================

export default function CategoryRow({
  category,
  apiBase = "/api/admin/category",
  editPathBase = "/admin/categories"
}) {
  const router = useRouter();
  const {
    image,
    name,
    level,
    featured,
    id
  } = category;
  const [featuredCategory, setFeaturedCategory] = useState(featured);
  const [busy, setBusy] = useState(false);

  // PERSIST THE FEATURED FLAG; REVERT THE OPTIMISTIC TOGGLE IF THE CALL FAILS
  const toggleFeatured = async () => {
    const next = !featuredCategory;
    setFeaturedCategory(next);
    setBusy(true);

    try {
      const response = await fetch(`${apiBase}/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          featured: next
        })
      });

      if (!response.ok) throw new Error("update_failed");

      router.refresh();
    } catch {
      setFeaturedCategory(!next);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;

    setBusy(true);

    try {
      const response = await fetch(`${apiBase}/${id}`, {
        method: "DELETE"
      });

      if (!response.ok) throw new Error("delete_failed");

      router.refresh();
    } catch {
      setBusy(false);
    }
  };
  return <StyledTableRow tabIndex={-1} role="checkbox">
      <StyledTableCell align="left">#{String(id).slice(0, 8)}</StyledTableCell>

      <StyledTableCell align="left">
        <CategoryWrapper>{name}</CategoryWrapper>
      </StyledTableCell>

      <StyledTableCell align="left">
        <Avatar variant="rounded" src={image || undefined} alt={name}>
          {name?.charAt(0)?.toUpperCase()}
        </Avatar>
      </StyledTableCell>

      <StyledTableCell align="left">{level}</StyledTableCell>

      <StyledTableCell align="left">
        <BazaarSwitch color="info" checked={featuredCategory} disabled={busy} onChange={toggleFeatured} />
      </StyledTableCell>

      <StyledTableCell align="center">
        <Link href={`${editPathBase}/${id}`}>
          <StyledIconButton>
            <Edit />
          </StyledIconButton>
        </Link>

        <StyledIconButton disabled={busy} onClick={handleDelete}>
          <Delete />
        </StyledIconButton>
      </StyledTableCell>
    </StyledTableRow>;
}
