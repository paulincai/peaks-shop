"use client";

import { usePathname, useRouter } from "next/navigation";

// MUI
import MuiPagination from "@mui/material/Pagination";
import { styled } from "@mui/material/styles";


// STYLED COMPONENT
export const StyledPagination = styled(MuiPagination)({
  display: "flex",
  marginTop: "2.5rem",
  justifyContent: "center"
});


// ==============================================================


// ==============================================================

export default function Pagination({
  count,
  page
}) {
  const router = useRouter();
  const pathname = usePathname();
  if (count <= 1) return null;
  // Only control the pager when the caller supplies the current page; otherwise
  // leave MUI's uncontrolled behavior intact so callers that do not thread a
  // page prop still move their active indicator on navigation.
  const controlledPage = page === undefined ? undefined : Math.min(Math.max(page, 1), count);
  return <StyledPagination count={count} page={controlledPage} onChange={(_, nextPage) => {
    const searchParams = new URLSearchParams();
    if (nextPage === 1) searchParams.delete("page");else searchParams.set("page", nextPage.toString());
    router.push(`${pathname}?${searchParams.toString()}`);
  }} />;
}
