"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// MUI
import Box from "@mui/material/Box";
import Dialog from "@mui/material/Dialog";
import Slider from "@mui/material/Slider";
import Button from "@mui/material/Button";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import DialogTitle from "@mui/material/DialogTitle";
import DialogContent from "@mui/material/DialogContent";
import DialogActions from "@mui/material/DialogActions";
import LoadingButton from "@mui/lab/LoadingButton";
import RotateLeftIcon from "@mui/icons-material/RotateLeft";
import RotateRightIcon from "@mui/icons-material/RotateRight";
import RestartAltIcon from "@mui/icons-material/RestartAlt";

// ==============================================================

// The largest edge used for the on-screen preview canvas. The bitmap is fixed
// and displayed responsively, so panning maps display pixels back to it.
const PREVIEW_MAX = 720;
const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

const DEFAULTS = {
  zoom: 1,
  rotation: 0,
  pan: { x: 0, y: 0 },
  brightness: 100,
  contrast: 100,
  saturation: 100,
};

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function sourceSize(source) {
  return {
    width: source?.width || source?.naturalWidth || 0,
    height: source?.height || source?.naturalHeight || 0,
  };
}

function filterString({ brightness, contrast, saturation }) {
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
}

// Decode once, honoring the EXIF orientation so portrait phone photos are not
// stored sideways. `createImageBitmap` is preferred; the <img> path is a
// fallback for browsers without the options bag.
async function loadSource(file) {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch {
      // fall through to the <img> path
    }
  }

  const url = URL.createObjectURL(file);

  try {
    return await new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("decode_failed"));
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Draws the source into a canvas of `width`×`height` using the current crop,
// zoom, rotation and color adjustments. The image always covers the frame, so
// panning is clamped to the available overflow on each axis.
function drawFrame(ctx, source, frame) {
  const { width, height, zoom, rotation, pan } = frame;
  const { width: srcW, height: srcH } = sourceSize(source);

  if (!srcW || !srcH) return;

  const rotated = rotation % 180 !== 0;
  const rotW = rotated ? srcH : srcW;
  const rotH = rotated ? srcW : srcH;
  const scale = Math.max(width / rotW, height / rotH) * zoom;
  const drawW = srcW * scale;
  const drawH = srcH * scale;
  const maxX = Math.max(0, (rotW * scale - width) / 2);
  const maxY = Math.max(0, (rotH * scale - height) / 2);
  const offX = clamp(pan.x * width, -maxX, maxX);
  const offY = clamp(pan.y * height, -maxY, maxY);

  ctx.save();
  ctx.clearRect(0, 0, width, height);
  ctx.filter = filterString(frame);
  ctx.translate(width / 2 + offX, height / 2 + offY);
  ctx.rotate((rotation * Math.PI) / 180);
  ctx.drawImage(source, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();
}

function supportsWebp() {
  try {
    const canvas = document.createElement("canvas");
    return canvas.toDataURL("image/webp").startsWith("data:image/webp");
  } catch {
    return false;
  }
}

// ==============================================================

export default function ImageEditor({
  open,
  file,
  aspect = 1,
  outputWidth = 1024,
  quality = 0.85,
  title = "Edit image",
  error: externalError = "",
  onCancel,
  onConfirm,
}) {
  const canvasRef = useRef(null);
  const sourceRef = useRef(null);
  const dragRef = useRef(null);

  const [source, setSource] = useState(null);
  const [state, setState] = useState(DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const previewW = aspect >= 1 ? PREVIEW_MAX : Math.round(PREVIEW_MAX * aspect);
  const previewH = aspect >= 1 ? Math.round(PREVIEW_MAX / aspect) : PREVIEW_MAX;

  // Load the picked file into a decoded source and reset all adjustments.
  useEffect(() => {
    if (!open || !file) return undefined;

    let cancelled = false;
    let created = null;

    loadSource(file)
      .then((loaded) => {
        created = loaded;

        if (cancelled) {
          loaded?.close?.();
          return;
        }

        sourceRef.current?.close?.();
        sourceRef.current = loaded;
        setSource(loaded);
      })
      .catch(() => {
        if (!cancelled) setError("We could not read that image. Try another file.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      created?.close?.();

      if (sourceRef.current === created) sourceRef.current = null;
    };
  }, [open, file]);

  // Release the decoded bitmap when the editor is dismissed.
  useEffect(
    () => () => {
      sourceRef.current?.close?.();
      sourceRef.current = null;
    },
    [],
  );

  // Repaint the preview whenever the source or any adjustment changes. The
  // draw is deferred to the next animation frame so rapid pointermove / slider
  // updates coalesce into a single paint per frame instead of one per event.
  useEffect(() => {
    if (!source || !canvasRef.current) return undefined;

    const frame = requestAnimationFrame(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      canvas.width = previewW;
      canvas.height = previewH;

      const ctx = canvas.getContext("2d");
      drawFrame(ctx, source, { ...state, width: previewW, height: previewH });
    });

    return () => cancelAnimationFrame(frame);
  }, [source, state, previewW, previewH]);

  const update = useCallback((patch) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handlePointerDown = (event) => {
    dragRef.current = { x: event.clientX, y: event.clientY, pan: state.pan };
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current || !canvasRef.current) return;

    // Map display pixels back to the fixed preview bitmap.
    const rect = canvasRef.current.getBoundingClientRect();
    const factorX = previewW / (rect.width || previewW);
    const factorY = previewH / (rect.height || previewH);
    const dx = (event.clientX - dragRef.current.x) * factorX;
    const dy = (event.clientY - dragRef.current.y) * factorY;

    update({
      pan: {
        x: dragRef.current.pan.x + dx / previewW,
        y: dragRef.current.pan.y + dy / previewH,
      },
    });
  };

  const handlePointerUp = (event) => {
    dragRef.current = null;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
  };

  // Render the final frame at the requested output size and encode it as a
  // portable WebP (JPEG fallback) before handing the File back to the caller.
  const renderOutput = async () => {
    const outW = Math.round(outputWidth);
    const outH = Math.max(1, Math.round(outputWidth / aspect));
    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;

    const ctx = canvas.getContext("2d");
    drawFrame(ctx, source, { ...state, width: outW, height: outH });

    const type = supportsWebp() ? "image/webp" : "image/jpeg";
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, type, quality),
    );

    if (!blob) throw new Error("encode_failed");

    const ext = type === "image/webp" ? "webp" : "jpg";
    return new File([blob], `upload.${ext}`, { type });
  };

  const handleConfirm = async () => {
    setError("");
    setSaving(true);

    try {
      const edited = await renderOutput();
      await onConfirm?.(edited);
    } catch {
      setError("We could not prepare that image. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const reset = () => setState(DEFAULTS);

  return <Dialog open={open} onClose={saving ? undefined : onCancel} maxWidth="sm" fullWidth>
      <DialogTitle sx={{
      pr: 6,
      fontWeight: 600
    }}>
        {title}
      </DialogTitle>

      <DialogContent dividers>
        <Box display="flex" justifyContent="center" bgcolor="grey.100" borderRadius="8px" overflow="hidden" sx={{
        touchAction: "none"
      }}>
          <Box component="canvas" ref={canvasRef} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerUp} sx={{
          width: "100%",
          maxWidth: previewW,
          height: "auto",
          display: "block",
          cursor: "grab",
          touchAction: "none",
          opacity: loading ? 0.4 : 1
        }} />
        </Box>

        {error || externalError ? <Typography variant="body2" color="error" mt={2}>
            {error || externalError}
          </Typography> : null}

        <Stack direction="row" spacing={1} alignItems="center" mt={3}>
          <Typography variant="body2" color="text.secondary" width={72}>
            Zoom
          </Typography>
          <Slider min={MIN_ZOOM} max={MAX_ZOOM} step={0.01} value={state.zoom} disabled={!source || saving} onChange={(_e, zoom) => update({
          zoom
        })} />
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" color="text.secondary" width={72}>
            Brightness
          </Typography>
          <Slider min={50} max={150} value={state.brightness} disabled={!source || saving} onChange={(_e, brightness) => update({
          brightness
        })} />
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" color="text.secondary" width={72}>
            Contrast
          </Typography>
          <Slider min={50} max={150} value={state.contrast} disabled={!source || saving} onChange={(_e, contrast) => update({
          contrast
        })} />
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center">
          <Typography variant="body2" color="text.secondary" width={72}>
            Color
          </Typography>
          <Slider min={0} max={200} value={state.saturation} disabled={!source || saving} onChange={(_e, saturation) => update({
          saturation
        })} />
        </Stack>

        <Stack direction="row" spacing={1} alignItems="center" mt={1}>
          <IconButton size="small" disabled={!source || saving} onClick={() => update({
          rotation: (state.rotation + 270) % 360
        })} aria-label="Rotate left">
            <RotateLeftIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" disabled={!source || saving} onClick={() => update({
          rotation: (state.rotation + 90) % 360
        })} aria-label="Rotate right">
            <RotateRightIcon fontSize="small" />
          </IconButton>
          <IconButton size="small" disabled={!source || saving} onClick={reset} aria-label="Reset adjustments">
            <RestartAltIcon fontSize="small" />
          </IconButton>
          <Typography variant="caption" color="text.secondary">
            Drag the image to reposition
          </Typography>
        </Stack>
      </DialogContent>

      <DialogActions sx={{
      px: 3,
      py: 2
    }}>
        <Button onClick={onCancel} disabled={saving} color="inherit">
          Cancel
        </Button>
        <LoadingButton onClick={handleConfirm} variant="contained" color="primary" loading={saving} disabled={!source || loading}>
          Save
        </LoadingButton>
      </DialogActions>
    </Dialog>;
}
