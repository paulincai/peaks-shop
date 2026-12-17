import { alpha } from "@mui/material/styles";
import { dark, grey, orange, secondary, success } from "./theme-colors";
import { typography } from "./typography";
import { classes } from "./utils";


// ========================================================


// =========================================================

export const components = {
  MuiCssBaseline: {
    styleOverrides: {
      html: {
        scrollBehavior: "smooth"
      },
      "*": {
        margin: 0,
        padding: 0,
        boxSizing: "border-box",
        scrollBehavior: "smooth"
      },
      button: {
        fontSize: 14,
        fontFamily: typography.fontFamily
      },
      a: {
        color: "inherit",
        textDecoration: "none"
      },
      // Browser autofill paints its own blue background over the field. Keep the
      // suggested value styled exactly like a manually typed one by delaying the
      // autofill background and inheriting the normal text color.
      "input:-webkit-autofill, input:-webkit-autofill:hover, input:-webkit-autofill:focus, input:-webkit-autofill:active": {
        WebkitTextFillColor: "inherit",
        caretColor: "inherit",
        transition: "background-color 5000s ease-in-out 0s"
      },
      ul: {
        margin: 0,
        padding: 0,
        listStyle: "none"
      },
      ".bg-white": {
        backgroundColor: "white"
      },
      // Buttons sitting on a steel (#8DA6C4) surface stay black, but keep the
      // global fully-rounded shape.
      ".on-steel .MuiButton-root": {
        color: dark.contrastText,
        backgroundColor: dark.main
      },
      ".on-steel .MuiButton-root.MuiButton-contained, .on-steel .MuiButton-root.MuiButton-outlined": {
        color: dark.contrastText,
        backgroundColor: dark.main,
        "&:hover": {
          backgroundColor: dark[800]
        }
      },
      ...classes()
    }
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        borderRadius: 12,
        boxShadow: "none"
      }
    }
  },
  MuiCard: {
    defaultProps: {
      elevation: 6
    },
    styleOverrides: {
      root: {
        borderRadius: 12
      }
    }
  },
  MuiPagination: {
    defaultProps: {
      color: "primary",
      shape: "rounded",
      variant: "outlined"
    }
  },
  MuiPaginationItem: {
    styleOverrides: {
      rounded: {
        borderRadius: 8
      },
      outlined: {
        borderColor: grey[300]
      }
    }
  },
  MuiMenuItem: {
    styleOverrides: {
      root: {
        paddingTop: 8,
        paddingBottom: 8
      }
    }
  },
  MuiSvgIcon: {
    styleOverrides: {
      root: {
        "& .secondary": {
          opacity: 0.4
        }
      }
    }
  },
  MuiTextField: {
    defaultProps: {
      size: "small",
      variant: "outlined"
    }
  },
  MuiInputLabel: {
    styleOverrides: {
      root: {
        zIndex: 0
      },
      sizeSmall: {
        lineHeight: "1.8em"
      }
    }
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: 8
      },
      sizeSmall: {
        lineHeight: "1.8em"
      },
      inputSizeSmall: {
        height: "1.8em"
      },
      notchedOutline: {
        borderColor: grey[300]
      }
    }
  },
  MuiButton: {
    variants: [{
      props: {
        color: "dark"
      },
      style: {
        color: "#fff",
        transition: "all 0.3s",
        backgroundColor: dark.main,
        ":hover": {
          backgroundColor: dark[800]
        }
      }
    }, {
      props: {
        color: "dark",
        variant: "outlined"
      },
      style: {
        color: dark.main,
        transition: "all 0.3s",
        backgroundColor: "transparent",
        ":hover": {
          backgroundColor: alpha(dark.main, 0.1)
        }
      }
    }, {
      props: {
        color: "orange"
      },
      style: {
        color: "white",
        backgroundColor: orange.main
      }
    }, {
      props: {
        color: "success"
      },
      style: {
        color: "white",
        backgroundColor: success.main
      }
    }],
    defaultProps: {
      color: "inherit"
    },
    styleOverrides: {
      sizeSmall: {
        borderRadius: 999
      },
      sizeMedium: {
        borderRadius: 999
      },
      sizeLarge: {
        padding: ".6rem 2.5rem",
        borderRadius: 999
      },
      root: {
        minWidth: 0,
        minHeight: 0,
        fontWeight: 500,
        textTransform: "capitalize",
        borderRadius: 999,
        "&.MuiButton-root.MuiButton-contained": {
          color: "#fff",
          backgroundColor: secondary.main,
          transition: "all 0.3s",
          "&:hover": {
            backgroundColor: secondary.dark
          }
        },
        "&.MuiButton-root.MuiButton-contained.Mui-disabled": {
          color: alpha("#fff", 0.75),
          backgroundColor: alpha(secondary.main, 0.45)
        },
        "&.MuiButton-root.MuiButton-outlined": {
          color: dark.main,
          borderColor: secondary.main,
          "&:hover": {
            borderColor: secondary.dark,
            backgroundColor: alpha(secondary.main, 0.12)
          }
        }
      }
    }
  },
  MuiChip: {
    defaultProps: {
      color: "primary"
    },
    styleOverrides: {
      labelSmall: {
        paddingInline: 12
      },
      colorSuccess: {
        color: success.main,
        backgroundColor: success[100]
      },
      colorSecondary: {
        color: secondary[500],
        backgroundColor: secondary[100]
      }
    }
  },
  MuiContainer: {
    defaultProps: {
      maxWidth: "xl"
    }
  },
  MuiBackdrop: {
    styleOverrides: {
      invisible: {
        background: "transparent",
        backdropFilter: "none"
      },
      root: {
        backdropFilter: "blur(4px)",
        background: "-webkit-linear-gradient(90deg, rgba(75, 85, 99, 0.8) 0%, rgba(55, 65, 81, 0.4) 100%)"
      }
    }
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        borderRadius: 999
      }
    }
  },
  MuiAvatar: {
    styleOverrides: {
      rounded: {
        borderRadius: 12
      }
    }
  },
  MuiPopover: {
    defaultProps: {
      elevation: 5
    },
    styleOverrides: {
      paper: {
        borderRadius: 8,
        marginTop: 4
      }
    }
  },
  MuiSlider: {
    styleOverrides: {
      valueLabel: {
        borderRadius: 8
      }
    }
  },
  MuiRating: {
    styleOverrides: {
      sizeSmall: {
        fontSize: 16
      }
    }
  }
};