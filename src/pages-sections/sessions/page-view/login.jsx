"use client";

import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";

export default function LoginPageView({
  next = "/",
  error = null,
  errorDescription = null,
}) {
  const loginHref =
    next && next !== "/"
      ? `/api/auth/login?next=${encodeURIComponent(next)}`
      : "/api/auth/login";

  return (
    <>
      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          Sign-in failed. Please try again.
          {errorDescription ? (
            <Typography variant="body2" sx={{ mt: 1 }}>
              {errorDescription}
            </Typography>
          ) : null}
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

      <Button
        fullWidth
        size="large"
        type="button"
        color="primary"
        variant="contained"
        component="a"
        href={loginHref}
      >
        Continue with touriel-oidc
      </Button>
    </>
  );
}
