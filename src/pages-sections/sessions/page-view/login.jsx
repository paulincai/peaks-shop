"use client";

import Alert from "@mui/material/Alert";
import LoadingButton from "@mui/lab/LoadingButton";
import Typography from "@mui/material/Typography";

export default function LoginPageView({ next = "/", error = null }) {
  const loginHref =
    next && next !== "/"
      ? `/api/auth/login?next=${encodeURIComponent(next)}`
      : "/api/auth/login";

  return (
    <>
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          Sign-in failed. Please try again.
        </Alert>
      ) : null}

      <Typography
        variant="body1"
        color="text.secondary"
        textAlign="center"
        sx={{ mb: 3 }}
      >
        Sign in with your organization account to continue.
      </Typography>

      <LoadingButton
        fullWidth
        size="large"
        type="button"
        color="primary"
        variant="contained"
        component="a"
        href={loginHref}
      >
        Continue with touriel-oidc
      </LoadingButton>
    </>
  );
}
