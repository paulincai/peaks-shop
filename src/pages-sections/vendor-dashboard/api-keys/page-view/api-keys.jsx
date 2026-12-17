"use client";

import { useState } from "react";

import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Card from "@mui/material/Card";
import Chip from "@mui/material/Chip";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

// GLOBAL CUSTOM COMPONENT
import PageWrapper from "../../page-wrapper";

function formatDateTime(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime()) ? "—" : date.toISOString().slice(0, 16).replace("T", " ");
}

function keyStatus(key) {
  if (key.revokedAt) return { label: "Revoked", color: "error" };
  if (key.expired) return { label: "Expired", color: "warning" };
  return { label: "Active", color: "success" };
}

export default function VendorApiKeysPageView({ shopSlug, apiKeys: initialKeys = [] }) {
  const [apiKeys, setApiKeys] = useState(initialKeys);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [creating, setCreating] = useState(false);
  const [revokingId, setRevokingId] = useState("");
  const [revealedKey, setRevealedKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState(null);

  const refresh = async () => {
    const response = await fetch(`/api/vendor/api-keys?shopSlug=${encodeURIComponent(shopSlug)}`);
    const payload = await response.json().catch(() => null);

    if (response.ok && Array.isArray(payload?.apiKeys)) {
      setApiKeys(payload.apiKeys);
    }
  };

  const openCreate = () => {
    setName("");
    setExpiresAt("");
    setRevealedKey("");
    setCopied(false);
    setStatus(null);
    setDialogOpen(true);
  };

  const handleCreate = async () => {
    setStatus(null);

    if (!name.trim()) {
      setStatus({ severity: "error", message: "Give the key a name so you can identify it later." });
      return;
    }

    setCreating(true);

    try {
      const response = await fetch("/api/vendor/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shopSlug,
          name: name.trim(),
          expiresAt: expiresAt || undefined,
        }),
      });
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message: payload?.error || "Could not create the API key.",
        });
        return;
      }

      setRevealedKey(payload.key || "");
      setCopied(false);
      await refresh();
    } catch {
      setStatus({ severity: "error", message: "Could not create the API key." });
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(revealedKey);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  const handleRevoke = async (key) => {
    if (!window.confirm(`Revoke API key "${key.name}"? Requests using it will stop working immediately.`)) return;

    setStatus(null);
    setRevokingId(key.id);

    try {
      const response = await fetch(
        `/api/vendor/api-keys/${encodeURIComponent(key.id)}?shopSlug=${encodeURIComponent(shopSlug)}`,
        { method: "DELETE" },
      );
      const payload = await response.json().catch(() => null);

      if (!response.ok) {
        setStatus({
          severity: "error",
          message: payload?.error || "Could not revoke the API key.",
        });
        return;
      }

      await refresh();
      setStatus({ severity: "success", message: `Revoked "${key.name}".` });
    } catch {
      setStatus({ severity: "error", message: "Could not revoke the API key." });
    } finally {
      setRevokingId("");
    }
  };

  const closeDialog = () => {
    if (creating) return;
    setDialogOpen(false);
    setRevealedKey("");
    setCopied(false);
  };

  return (
    <PageWrapper
      title="API Keys"
      action={
        <Button variant="contained" onClick={openCreate}>
          Create API key
        </Button>
      }
    >
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Read-only keys for the Shop API v1 (<code>/api/v1/shop/*</code>). Send the key as{" "}
        <code>Authorization: Bearer &lt;key&gt;</code>. Each key is tied to this shop and can be
        revoked at any time.
      </Typography>

      {status && (
        <Alert severity={status.severity} sx={{ mb: 2 }} onClose={() => setStatus(null)}>
          {status.message}
        </Alert>
      )}

      <Card>
        <TableContainer>
          <Table sx={{ minWidth: 760 }}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Key</TableCell>
                <TableCell>Scopes</TableCell>
                <TableCell>Created</TableCell>
                <TableCell>Last used</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {apiKeys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7}>
                    <Typography variant="body2" color="text.secondary" sx={{ py: 3, textAlign: "center" }}>
                      No API keys yet. Create one to connect an external reporting tool.
                    </Typography>
                  </TableCell>
                </TableRow>
              ) : (
                apiKeys.map((key) => {
                  const statusInfo = keyStatus(key);
                  const active = !key.revokedAt && !key.expired;
                  return (
                    <TableRow key={key.id} hover>
                      <TableCell>
                        <Typography variant="body2" fontWeight={600}>
                          {key.name}
                        </Typography>
                        {key.createdByName && (
                          <Typography variant="caption" color="text.secondary">
                            by {key.createdByName}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Box component="code" sx={{ fontFamily: "monospace", fontSize: 12 }}>
                          pks_{key.prefix}_…
                        </Box>
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap>
                          {key.scopes.map((scope) => (
                            <Chip key={scope} label={scope} size="small" variant="outlined" />
                          ))}
                        </Stack>
                      </TableCell>
                      <TableCell>{formatDateTime(key.createdAt)}</TableCell>
                      <TableCell>{formatDateTime(key.lastUsedAt)}</TableCell>
                      <TableCell>
                        <Chip label={statusInfo.label} size="small" color={statusInfo.color} variant="outlined" />
                      </TableCell>
                      <TableCell align="right">
                        {active ? (
                          <Button
                            size="small"
                            color="error"
                            disabled={revokingId === key.id}
                            onClick={() => handleRevoke(key)}
                          >
                            Revoke
                          </Button>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            —
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={dialogOpen} onClose={closeDialog} fullWidth maxWidth="sm">
        <DialogTitle>Create API key</DialogTitle>
        <DialogContent>
          {revealedKey ? (
            <Stack spacing={2} sx={{ pt: 1 }}>
              <Alert severity="warning">
                Copy this key now. It is shown only once and cannot be recovered.
              </Alert>
              <Box
                component="code"
                sx={{
                  display: "block",
                  p: 2,
                  borderRadius: 1,
                  bgcolor: "action.hover",
                  fontFamily: "monospace",
                  fontSize: 12,
                  wordBreak: "break-all",
                }}
              >
                {revealedKey}
              </Box>
              <Button variant="outlined" onClick={handleCopy}>
                {copied ? "Copied" : "Copy key"}
              </Button>
            </Stack>
          ) : (
            <Stack spacing={2} sx={{ pt: 1 }}>
              {status?.severity === "error" && <Alert severity="error">{status.message}</Alert>}
              <TextField
                label="Key name"
                placeholder="e.g. Touriel Sports reporting"
                value={name}
                onChange={(event) => setName(event.target.value)}
                fullWidth
                autoFocus
              />
              <TextField
                label="Expires on (optional)"
                type="date"
                value={expiresAt}
                onChange={(event) => setExpiresAt(event.target.value)}
                InputLabelProps={{ shrink: true }}
                fullWidth
              />
            </Stack>
          )}
        </DialogContent>
        <DialogActions>
          {revealedKey ? (
            <Button onClick={closeDialog}>Done</Button>
          ) : (
            <>
              <Button onClick={closeDialog} disabled={creating}>
                Cancel
              </Button>
              <Button onClick={handleCreate} variant="contained" disabled={creating}>
                {creating ? "Creating…" : "Create key"}
              </Button>
            </>
          )}
        </DialogActions>
      </Dialog>
    </PageWrapper>
  );
}
