/* eslint-disable @next/next/no-img-element */
import { CURRENCY } from "lib/seo/site";

import {
  INSTRUMENT_SERIF_ITALIC,
  MANROPE_700,
  PEAKS_LOGO_WHITE,
  SYNE_800,
} from "./fonts";

// Satori only supports one static instance per font file. These are the brand
// weights exported by peaks-sports (Syne 800, Manrope 700, Instrument Serif
// Italic) and decoded once per server process.
export const OG_FONTS = [
  {
    name: "Syne",
    data: Buffer.from(SYNE_800, "base64"),
    weight: 800,
    style: "normal",
  },
  {
    name: "Manrope",
    data: Buffer.from(MANROPE_700, "base64"),
    weight: 700,
    style: "normal",
  },
  {
    name: "Instrument Serif",
    data: Buffer.from(INSTRUMENT_SERIF_ITALIC, "base64"),
    weight: 400,
    style: "italic",
  },
];

const LOGO = {
  uri: `data:image/png;base64,${PEAKS_LOGO_WHITE}`,
  width: 142,
  height: 45,
};

const C = {
  bone: "#F3F0E6",
  navyDeep: "#07131C",
  clay: "#F05B2D",
  ink: "#10130E",
  boneMuted: "rgba(243,240,230,0.64)",
  boneFaint: "rgba(243,240,230,0.22)",
};

function clamp(value, max) {
  const text = String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (text.length <= max) return text;

  const cut = text.slice(0, max);
  const boundary = cut.lastIndexOf(" ");
  const body = boundary > max * 0.6 ? cut.slice(0, boundary) : cut;

  return `${body.trimEnd()}…`;
}

function formatMarket(value) {
  return value || "PEAKS SPORTS";
}

function formatCategory(value) {
  const text = String(value || "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return text ? text.toUpperCase() : "PEAKS SPORTS";
}

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount)) return `${CURRENCY} 0.00`;

  return `${CURRENCY} ${new Intl.NumberFormat("en-AE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)}`;
}

function productTitleSize(title) {
  const length = String(title || "").length;

  if (length <= 12) return 64;
  if (length <= 18) return 58;
  if (length <= 26) return 52;

  return 46;
}

function eyebrow(text) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
      <div
        style={{
          width: 30,
          height: 2,
          backgroundColor: C.clay,
        }}
      />
      <div
        style={{
          display: "flex",
          fontFamily: "Manrope",
          fontWeight: 700,
          fontSize: 17,
          letterSpacing: 3.4,
          textTransform: "uppercase",
          color: C.boneMuted,
        }}
      >
        {text}
      </div>
    </div>
  );
}

function brandLogo() {
  return (
    <img
      alt=""
      src={LOGO.uri}
      width={LOGO.width}
      height={LOGO.height}
      style={{ width: LOGO.width, height: LOGO.height }}
    />
  );
}

function topRow(label) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
      }}
    >
      {brandLogo()}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          fontFamily: "Manrope",
          fontWeight: 700,
          fontSize: 16,
          letterSpacing: 3.2,
          textTransform: "uppercase",
          color: C.boneMuted,
        }}
      >
        <div
          style={{
            width: 8,
            height: 8,
            borderRadius: 99,
            backgroundColor: C.clay,
          }}
        />
        {label}
      </div>
    </div>
  );
}

function bottomRow() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        paddingTop: 18,
        borderTop: `1px solid ${C.boneFaint}`,
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: "Manrope",
          fontWeight: 700,
          fontSize: 16,
          letterSpacing: 3.2,
          textTransform: "uppercase",
          color: C.boneMuted,
        }}
      >
        peakssports.com
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: "Manrope",
          fontWeight: 700,
          fontSize: 16,
          letterSpacing: 3.2,
          textTransform: "uppercase",
          color: C.bone,
        }}
      >
        Shop the collection
      </div>
    </div>
  );
}

export function homeOgCard({ hero, productCount } = {}) {
  const countLabel =
    Number(productCount) > 0
      ? `${Number(productCount)} pieces in the collection`
      : "Official apparel & gear";

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: C.navyDeep,
        fontFamily: "Manrope",
        overflow: "hidden",
      }}
    >
      {hero ? (
        <img
          alt=""
          src={hero}
          width={1270}
          height={630}
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: 1270,
            height: 630,
            objectFit: "cover",
            objectPosition: "centre",
          }}
        />
      ) : null}

      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background:
            "linear-gradient(90deg, rgba(5,12,20,0.97) 0%, rgba(5,12,20,0.9) 34%, rgba(5,12,20,0.62) 55%, rgba(5,12,20,0.16) 76%, rgba(5,12,20,0.04) 100%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          width: "100%",
          height: "100%",
          background:
            "linear-gradient(180deg, rgba(5,12,20,0.18) 0%, rgba(5,12,20,0.02) 42%, rgba(5,12,20,0.78) 100%)",
        }}
      />

      <div
        style={{
          position: "absolute",
          top: 44,
          left: 60,
          right: 60,
          bottom: 40,
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
        }}
      >
        {topRow("Official store")}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", marginBottom: 20 }}>
            {eyebrow("Peaks Sports Store")}
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: "Syne",
              fontWeight: 800,
              fontSize: 92,
              lineHeight: 0.88,
              letterSpacing: 0.4,
              textTransform: "uppercase",
              color: C.bone,
              maxWidth: 780,
            }}
          >
            <div style={{ display: "flex" }}>Born in the</div>
            <div style={{ display: "flex" }}>mountains.</div>
          </div>

          <div
            style={{
              display: "flex",
              fontFamily: "Instrument Serif",
              fontStyle: "italic",
              fontSize: 46,
              lineHeight: 1.1,
              color: "#D7A0AD",
              marginTop: 18,
            }}
          >
            Made for everywhere.
          </div>

          <div
            style={{
              display: "flex",
              fontFamily: "Manrope",
              fontWeight: 700,
              fontSize: 20,
              letterSpacing: 1.6,
              textTransform: "uppercase",
              color: C.boneMuted,
              marginTop: 24,
              marginBottom: 26,
            }}
          >
            {countLabel}
          </div>

          {bottomRow()}
        </div>
      </div>
    </div>
  );
}

export function productOgCard({ product, image } = {}) {
  const title = clamp(product?.name || "Peaks Sports", 48).toUpperCase();
  const description = clamp(product?.description, 100);
  const category = formatCategory(product?.categories?.[0]);
  const price = formatPrice(product?.price);
  const originalPrice =
    product?.originalPrice &&
    Number(product.originalPrice) > Number(product.price)
      ? formatPrice(product.originalPrice)
      : null;
  const discount = Number(product?.discount) || 0;

  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: "100%",
        height: "100%",
        backgroundColor: C.navyDeep,
        fontFamily: "Manrope",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: 742,
          height: "100%",
          padding: 60,
        }}
      >
        {topRow("Official store")}

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: "100%",
            marginTop: 18,
          }}
        >
          <div style={{ display: "flex", marginBottom: 18 }}>
            {eyebrow(category)}
          </div>

          <div
            style={{
              display: "flex",
              fontFamily: "Syne",
              fontWeight: 800,
              fontSize: productTitleSize(title),
              lineHeight: 0.9,
              letterSpacing: 0.3,
              textTransform: "uppercase",
              color: C.bone,
              maxWidth: 622,
            }}
          >
            {title}
          </div>

          {description ? (
            <div
              style={{
                display: "flex",
                fontFamily: "Instrument Serif",
                fontStyle: "italic",
                fontSize: 30,
                lineHeight: 1.24,
                color: "rgba(243,240,230,0.82)",
                marginTop: 18,
                maxWidth: 560,
              }}
            >
              {description}
            </div>
          ) : null}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 16,
              marginTop: 28,
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "center",
                paddingTop: 12,
                paddingBottom: 12,
                paddingLeft: 20,
                paddingRight: 22,
                borderRadius: 999,
                backgroundColor: C.bone,
                color: C.ink,
                fontFamily: "Manrope",
                fontWeight: 700,
                fontSize: 24,
                letterSpacing: 0.4,
              }}
            >
              {price}
            </div>

            {originalPrice ? (
              <div
                style={{
                  display: "flex",
                  fontFamily: "Manrope",
                  fontWeight: 700,
                  fontSize: 20,
                  color: C.boneMuted,
                  textDecoration: "line-through",
                }}
              >
                {originalPrice}
              </div>
            ) : null}

            {discount > 0 ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  paddingTop: 10,
                  paddingBottom: 10,
                  paddingLeft: 16,
                  paddingRight: 16,
                  borderRadius: 999,
                  backgroundColor: C.clay,
                  color: C.ink,
                  fontFamily: "Manrope",
                  fontWeight: 700,
                  fontSize: 18,
                  letterSpacing: 1.2,
                }}
              >
                {`-${discount}%`}
              </div>
            ) : null}
          </div>
        </div>

        {bottomRow()}
      </div>

      <div
        style={{
          position: "relative",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          width: 458,
          height: "100%",
          backgroundColor: "#FFFFFF",
        }}
      >
        {image ? (
          <img
            alt=""
            src={image}
            width={398}
            height={500}
            style={{
              width: 398,
              height: 500,
              objectFit: "contain",
            }}
          />
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 18,
            }}
          >
            {brandLogo()}
            <div
              style={{
                display: "flex",
                fontFamily: "Manrope",
                fontWeight: 700,
                fontSize: 15,
                letterSpacing: 3,
                textTransform: "uppercase",
                color: "rgba(7,19,28,0.55)",
              }}
            >
              {formatMarket(product?.shop?.name)}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
