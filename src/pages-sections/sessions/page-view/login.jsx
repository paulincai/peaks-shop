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

      <Button
        fullWidth
        size="small"
        type="button"
        color="primary"
        variant="contained"
        component="a"
        href={loginHref}
      >
        Sign In
      </Button>
    </>
  );
}
