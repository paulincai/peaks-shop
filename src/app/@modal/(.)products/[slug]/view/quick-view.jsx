"use client";

import { useRouter } from "next/navigation";

// MUI
import Box from "@mui/material/Box";
import Grid from "@mui/material/Grid";
import Dialog from "@mui/material/Dialog";
import Divider from "@mui/material/Divider";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import DialogContent from "@mui/material/DialogContent";
import Button from "@mui/material/Button";
import Close from "@mui/icons-material/Close";

// GLOBAL CUSTOM CONTEXT
import { useEmbedNavigation } from "contexts/EmbedContext";

// GLOBAL CUSTOM COMPONENTS
import { Carousel } from "components/carousel";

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
        "& .MuiDialog-paper": {
          backgroundColor: "#fff",
        },
      }}
    >
      <DialogContent
        sx={{
          maxWidth: 900,
          width: "100%",
          backgroundColor: "#fff",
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
              {product.images.length > 1 ? (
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
              ) : (
                <Box
                  src={product.images[0]}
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
              )}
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

              <Typography
                variant="body1"
                sx={{
                  mt: 2,
                  mb: 2,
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

              <Button
                size="large"
                color="secondary"
                variant="contained"
                onClick={handleSelectSize}
                sx={{
                  padding: ".6rem 2rem",
                }}
              >
                Select size
              </Button>
            </Grid>
          </Grid>
        </div>

        <IconButton
          onClick={router.back}
          sx={{
            position: "absolute",
            top: 12,
            right: 12,
            backgroundColor: "secondary.main",
            color: "#fff",
            ":hover": {
              backgroundColor: "secondary.dark",
            },
          }}
        >
          <Close fontSize="small" />
        </IconButton>
      </DialogContent>
    </Dialog>
  );
}
