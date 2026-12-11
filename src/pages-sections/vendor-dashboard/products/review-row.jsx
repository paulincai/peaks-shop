import Image from "next/image";

import Avatar from "@mui/material/Avatar";
import Chip from "@mui/material/Chip";
import Rating from "@mui/material/Rating";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENTS
import FlexBox from "components/flex-box/flex-box";

// STYLED COMPONENTS
import { StyledTableCell, StyledTableRow } from "../styles";

const STATUS_COLORS = {
  published: "success",
  pending: "warning",
  hidden: "default",
};

export default function ReviewRow({ review }) {
  return (
    <StyledTableRow tabIndex={-1} role="checkbox">
      <StyledTableCell align="left">
        <FlexBox alignItems="center" gap={1.5}>
          {review.productImage ? (
            <Avatar variant="rounded">
              <Image
                fill
                src={review.productImage}
                alt={review.product}
                sizes="(60px, 60px)"
              />
            </Avatar>
          ) : null}

          <Typography variant="h6">{review.product}</Typography>
        </FlexBox>
      </StyledTableCell>

      <StyledTableCell align="left">{review.customer}</StyledTableCell>

      <StyledTableCell align="left">
        <Rating
          value={review.rating}
          size="small"
          readOnly
          sx={{ color: "warning.main" }}
        />
      </StyledTableCell>

      <StyledTableCell align="left">{review.comment}</StyledTableCell>

      <StyledTableCell align="left">
        <Chip
          size="small"
          label={review.status}
          color={STATUS_COLORS[review.status] || "default"}
          sx={{ textTransform: "capitalize" }}
        />
      </StyledTableCell>
    </StyledTableRow>
  );
}
