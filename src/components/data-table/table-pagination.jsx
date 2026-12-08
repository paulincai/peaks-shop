import Pagination from "@mui/material/Pagination";
import { styled } from "@mui/material/styles";


// STYLED COMPONENT
const StyledPagination = styled(Pagination)(({
  theme
}) => ({
  "& .MuiPaginationItem-root": {
    fontSize: 14,
    fontWeight: 500,
    color: theme.palette.grey[900],
    border: `1px solid transparent`
  },
  "& .MuiPaginationItem-page:hover": {
    borderRadius: 20,
    backgroundColor: "transparent",
    color: theme.palette.info.main,
    border: `1px solid ${theme.palette.info.main}`
  },
  "& .MuiPaginationItem-page.Mui-selected": {
    borderRadius: 20,
    backgroundColor: "transparent",
    color: theme.palette.info.main,
    border: `1px solid ${theme.palette.info.main}`,
    ":hover": {
      backgroundColor: "transparent"
    }
  },
  "& .MuiPaginationItem-previousNext": {
    margin: 10,
    borderRadius: 20,
    color: theme.palette.info.main,
    border: `1px solid ${theme.palette.info.main}`,
    "&:hover": {
      backgroundColor: "transparent"
    }
  }
}));
export default function TablePagination({
  count,
  ...props
}) {
  // A single page (or none) has nothing to paginate, so hide the icons
  // entirely instead of rendering a lone active page button.
  if (!count || count <= 1) return null;
  return <StyledPagination count={count} {...props} />;
}
