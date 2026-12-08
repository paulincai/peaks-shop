"use client";

import { useRouter } from "next/navigation";

// MUI
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Rating from "@mui/material/Rating";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import DialogContent from "@mui/material/DialogContent";
import LoadingButton from "@mui/lab/LoadingButton";
import Close from "@mui/icons-material/Close";

// GLOBAL CUSTOM CONTEXT
import { useEmbedNavigation } from "contexts/EmbedContext";

// GLOBAL CUSTOM COMPONENTS
import { Carousel } from "components/carousel";
import FlexBox from "components/flex-box/flex-box";

// CUSTOM UTILS LIBRARY FUNCTION
import { currency } from "lib";

// CUSTOM DATA MODEL

// =====================================================

// =====================================================

export default function ProductQuickView({ product }) {
  const router = useRouter();
  const { push } = useEmbedNavigation();

  // Quick view has no size selector, so it hands the shopper to the full
  // product page where an available size can be chosen before adding to cart.
  const handleSelectSize = () => {
    push(`/products/${product.slug}`);
  };
  return (
    <Dialog
      open
      maxWidth={false}
      onClose={router.back}
      sx={{
        zIndex: 1501,
        boxShadow: 5,
      }}
    >
      <DialogContent
        sx={{
          maxWidth: 900,
          width: "100%",
        }}
      >
        <div>
          <Grid container spacing={3}>
            <Grid
              size={{
                md: 6,
                xs: 12,
              }}
            >
              <Carousel
                slidesToShow={1}
                arrowStyles={{
                  boxShadow: 0,
                  color: "primary.main",
                  backgroundColor: "transparent",
                }}
              >
                {product.images.map((item, index) => (
                  <Box
                    key={index}
                    src={item}
                    component="img"
                    alt="product"
                    sx={{
                      mx: "auto",
                      width: "100%",
                      objectFit: "contain",
                      height: {
                        sm: 400,
                        xs: 250,
                      },
                    }}
                  />
                ))}
              </Carousel>
            </Grid>

            <Grid
              alignSelf="center"
              size={{
                md: 6,
                xs: 12,
              }}
            >
              <Typography
                variant="body1"
                sx={{
                  color: "grey.500",
                  textTransform: "uppercase",
                  textDecoration: "underline",
                }}
              >
                {product.categories[0] || "Cosmetic"}
              </Typography>

              <Typography
                variant="h2"
                sx={{
                  pt: 1,
                  pb: 2,
                  lineHeight: 1,
                }}
              >
                {product.title}
              </Typography>

              <Typography variant="h1" color="primary">
                {currency(product.price)}
              </Typography>

              <FlexBox alignItems="center" gap={1} mt={2}>
                <Rating size="small" color="warn" value={4} readOnly />
                <Typography variant="h6" lineHeight="1">
                  (50)
                </Typography>
              </FlexBox>

              <Typography
                variant="body1"
                sx={{
                  my: 2,
                }}
              >
                {product?.description ||
                  "Sed egestas, ante et vulputate volutpat, eros pede semper est, vitae luctus metus libero eu augue. Morbi purus liberpuro ate vol faucibus adipiscing."}
              </Typography>

              <Divider
                sx={{
                  mb: 2,
                }}
              />

              <LoadingButton
                size="large"
                color="dark"
                variant="contained"
                onClick={handleSelectSize}
              >
                Select size
              </LoadingButton>
            </Grid>
          </Grid>
        </div>

        <IconButton
          onClick={router.back}
          sx={{
            position: "absolute",
            top: 3,
            right: 3,
          }}
        >
          <Close fontSize="small" color="secondary" />
        </IconButton>
      </DialogContent>
    </Dialog>
  );
}
