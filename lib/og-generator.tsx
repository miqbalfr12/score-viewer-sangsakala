import { ImageResponse } from 'next/og';
import fs from 'fs';
import path from 'path';
import { resolveEventSlug, getEventMetadata } from './eventResolver';

export interface OgConfig {
  host?: string;
  badge?: string;
  titleLine1: string;
  titleLine2: string;
  description: string;
  chips?: { icon: string; label: string }[];
  roleBadge?: string;
}

export async function generateScoreViewerOg(config: OgConfig) {
  const host = (config.host || '').toLowerCase();
  const detectedSlug = resolveEventSlug(host) || (process.env.NEXT_PUBLIC_EVENT_SUBDOMAIN || '').toLowerCase();
  const event = await getEventMetadata(detectedSlug);

  // Load Fonts
  const oswaldBold = await fs.promises.readFile(
    path.join(process.cwd(), 'public/fonts/Oswald-Bold.ttf')
  );
  const shareTechMono = await fs.promises.readFile(
    path.join(process.cwd(), 'public/fonts/ShareTechMono.ttf')
  );

  // Event Context (Dinamis dari config.og DB SSOT dengan fallback rapi)
  const eventName =
    event?.og?.badgeName ||
    event?.viewerHeader?.title ||
    (event?.name && event.name.length > 35 ? `${event.name.slice(0, 32)}...` : event?.name) ||
    (detectedSlug ? detectedSlug.toUpperCase() : 'INDONESIA HORSEBOW COMPETITION 2026');

  const rawLocation = event?.venue || event?.location || '';
  const locationText =
    event?.og?.location ||
    (rawLocation
      ? `LOC // ${rawLocation.toUpperCase().replace(/[^A-Z0-9]/g, '_').replace(/_+/g, '_').slice(0, 28)}`
      : 'LOC // STADION_JAYARAGA_GARUT');

  // Accent & Glow Colors (Dinamis dari config.og DB SSOT)
  const accentColor =
    event?.og?.accentColor ||
    (host.includes('formasprov') ? '#00A651' : host.includes('selekcab') ? '#10B981' : '#FF4655');

  const glowColor =
    event?.og?.glowColor ||
    (accentColor.startsWith('#')
      ? `${accentColor}2E`
      : 'rgba(255, 70, 85, 0.18)');

  // Dynamic Logo Resolver:
  // Prioritas:
  // 1. config.og.logoUrl jika didefinisikan eksplisit
  // 2. Logo spesifik event (elemen TERAKHIR dari viewerHeader.logos, bukan KORMI [0])
  //    Contoh: Jika ada [KORMI, FESPATI, IHC] -> ambil IHC (index terakhir)
  //    Contoh: Jika ada [KORMI, FESPATI GARUT] -> ambil FESPATI GARUT (index terakhir)
  // 3. Fallback file lokal
  let logoBase64 = '';
  try {
    const logos = event?.viewerHeader?.logos || [];
    const eventSpecificLogo = logos.length > 0 ? logos[logos.length - 1] : null;

    const customLogoUrl =
      event?.og?.logoUrl ||
      eventSpecificLogo?.darkUrl ||
      eventSpecificLogo?.url;

    if (customLogoUrl) {
      const cleanLogoPath = customLogoUrl.startsWith('/') ? customLogoUrl.slice(1) : customLogoUrl;
      const fullLogoPath = path.join(process.cwd(), 'public', cleanLogoPath);
      if (fs.existsSync(fullLogoPath)) {
        const logoBuffer = await fs.promises.readFile(fullLogoPath);
        logoBase64 = `data:image/png;base64,${logoBuffer.toString('base64')}`;
      }
    }
  } catch (err) {
    console.warn('[OG Generator] Error loading custom logo from DB config:', err);
  }

  // Fallback logo if custom logo not found
  if (!logoBase64) {
    const isFormasprov = host.includes('formasprov');
    const isSelekcab = !isFormasprov && (host.includes('selekcab') || host.includes('scoring-day'));
    const fallbackLogoName = isFormasprov
      ? 'logo-formasprov-og.png'
      : isSelekcab
      ? 'logo-fespati-garut-og.png'
      : 'logo-ihc-og.png';

    const fallbackPath = path.join(process.cwd(), 'public', fallbackLogoName);
    if (fs.existsSync(fallbackPath)) {
      const fallbackBuffer = await fs.promises.readFile(fallbackPath);
      logoBase64 = `data:image/png;base64,${fallbackBuffer.toString('base64')}`;
    }
  }

  const defaultChips = [
    { icon: '🎯', label: 'LIVE BANTALAN' },
    { icon: '⚡', label: 'LEADERBOARD REAL-TIME' },
    { icon: '🏆', label: 'SKOR AKURAT' },
  ];
  const chips = config.chips || defaultChips;

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: '#080B10',
          backgroundImage: `radial-gradient(circle at 85% 50%, ${glowColor} 0%, rgba(8, 11, 16, 0) 65%), linear-gradient(135deg, #0B0E14 0%, #080B10 100%)`,
          color: '#ECE8E1',
          padding: '44px 52px',
          position: 'relative',
          overflow: 'hidden',
          fontFamily: 'Share Tech Mono, monospace',
        }}
      >
        {/* Tactical Coordinate Grid Overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            backgroundImage:
              'linear-gradient(rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.035) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
            pointerEvents: 'none',
          }}
        />

        {/* Tactical Crosshairs (+) at 4 Corners */}
        <div
          style={{
            position: 'absolute',
            top: 20,
            left: 24,
            color: accentColor,
            fontSize: 20,
            display: 'flex',
            opacity: 0.8,
          }}
        >
          +
        </div>
        <div
          style={{
            position: 'absolute',
            top: 20,
            right: 24,
            color: accentColor,
            fontSize: 20,
            display: 'flex',
            opacity: 0.8,
          }}
        >
          +
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 20,
            left: 24,
            color: accentColor,
            fontSize: 20,
            display: 'flex',
            opacity: 0.8,
          }}
        >
          +
        </div>
        <div
          style={{
            position: 'absolute',
            bottom: 20,
            right: 24,
            color: accentColor,
            fontSize: 20,
            display: 'flex',
            opacity: 0.8,
          }}
        >
          +
        </div>

        {/* Top Accent Line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 3,
            display: 'flex',
            background: `linear-gradient(90deg, transparent 0%, ${accentColor} 30%, ${accentColor} 70%, transparent 100%)`,
          }}
        />

        {/* Top HUD Status Row */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            width: '100%',
            zIndex: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12,
              letterSpacing: '0.18em',
              color: 'rgba(236, 232, 225, 0.7)',
            }}
          >
            <div
              style={{
                width: 8,
                height: 8,
                backgroundColor: accentColor,
                borderRadius: '50%',
                display: 'flex',
                boxShadow: `0 0 10px ${accentColor}`,
              }}
            />
            <span>LIVE.SCORING.HUB // SANGSAKALA PRECISION</span>
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 12,
              letterSpacing: '0.18em',
              color: 'rgba(236, 232, 225, 0.6)',
            }}
          >
            <span>{locationText}</span>
            <span style={{ color: accentColor, fontWeight: 'bold' }}>
              [+07:00_WIB]
            </span>
          </div>
        </div>



        {/* Main Content Area */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            zIndex: 10,
            margin: 'auto 0',
          }}
        >
          {/* Left Text Column */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              maxWidth: 780,
            }}
          >
            {/* Pill Badges Row */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                marginBottom: 16,
              }}
            >
              {/* Event Badge */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '5px 12px',
                  backgroundColor: 'rgba(255, 255, 255, 0.06)',
                  border: '1px solid rgba(255, 255, 255, 0.15)',
                }}
              >
                <div
                  style={{
                    width: 6,
                    height: 6,
                    backgroundColor: accentColor,
                    display: 'flex',
                  }}
                />
                <span
                  style={{
                    fontSize: 11,
                    letterSpacing: '0.18em',
                    color: '#ECE8E1',
                    fontWeight: 'bold',
                  }}
                >
                  {eventName}
                </span>
              </div>

              {/* Role / Module Badge (If provided) */}
              {config.roleBadge && (
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 12px',
                    backgroundColor: `${accentColor}25`,
                    border: `1px solid ${accentColor}80`,
                    color: accentColor,
                    fontSize: 11,
                    fontWeight: 'bold',
                    letterSpacing: '0.15em',
                  }}
                >
                  <span>//</span>
                  <span>{config.roleBadge}</span>
                </div>
              )}
            </div>

            {/* Display Headline */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                fontFamily: 'Oswald, sans-serif',
                fontSize: 64,
                fontWeight: 700,
                lineHeight: 1.05,
                letterSpacing: '-0.01em',
                textTransform: 'uppercase',
                marginBottom: 16,
              }}
            >
              <span
                style={{
                  color: '#ECE8E1',
                  textShadow: '0 2px 10px rgba(0,0,0,0.5)',
                }}
              >
                {config.titleLine1}
              </span>
              <span
                style={{
                  color: accentColor,
                  textShadow: `0 0 30px ${accentColor}80`,
                }}
              >
                {config.titleLine2}
              </span>
            </div>

            {/* Sub-Headline Description */}
            <p
              style={{
                fontSize: 20,
                color: 'rgba(236, 232, 225, 0.78)',
                lineHeight: 1.45,
                margin: 0,
                maxWidth: 720,
                fontFamily: 'sans-serif',
              }}
            >
              {config.description}
            </p>
          </div>

          {/* Right Logo Card */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
              padding: '24px 28px',
              backgroundColor: 'rgba(11, 14, 20, 0.8)',
              border: `1px solid ${accentColor}50`,
              boxShadow: `0 0 30px ${accentColor}20`,
              marginRight: 10,
            }}
          >
            {/* Corner Brackets */}
            <div
              style={{
                position: 'absolute',
                top: -1,
                left: -1,
                width: 10,
                height: 10,
                borderTop: `2px solid ${accentColor}`,
                borderLeft: `2px solid ${accentColor}`,
                display: 'flex',
              }}
            />
            <div
              style={{
                position: 'absolute',
                top: -1,
                right: -1,
                width: 10,
                height: 10,
                borderTop: `2px solid ${accentColor}`,
                borderRight: `2px solid ${accentColor}`,
                display: 'flex',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: -1,
                left: -1,
                width: 10,
                height: 10,
                borderBottom: `2px solid ${accentColor}`,
                borderLeft: `2px solid ${accentColor}`,
                display: 'flex',
              }}
            />
            <div
              style={{
                position: 'absolute',
                bottom: -1,
                right: -1,
                width: 10,
                height: 10,
                borderBottom: `2px solid ${accentColor}`,
                borderRight: `2px solid ${accentColor}`,
                display: 'flex',
              }}
            />

            <img
              src={logoBase64}
              alt="Event Logo"
              style={{
                width: 160,
                height: 160,
                objectFit: 'contain',
                filter: `drop-shadow(0 0 15px ${accentColor}40)`,
              }}
            />

            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                marginTop: 14,
                borderTop: '1px solid rgba(255, 255, 255, 0.1)',
                paddingTop: 8,
                width: '100%',
              }}
            >
              <span
                style={{
                  fontFamily: 'Oswald, sans-serif',
                  fontSize: 16,
                  fontWeight: 700,
                  letterSpacing: '0.15em',
                  color: '#ECE8E1',
                }}
              >
                LIVE SCORING
              </span>
              <span
                style={{
                  fontSize: 10,
                  letterSpacing: '0.2em',
                  color: accentColor,
                  fontWeight: 'bold',
                  marginTop: 2,
                }}
              >
                OFFICIAL PORTAL
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Feature Chips Row */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            width: '100%',
            zIndex: 10,
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            paddingTop: 16,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
            }}
          >
            {chips.map((chip, idx) => (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 14px',
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                  border: '1px solid rgba(255, 255, 255, 0.12)',
                  fontSize: 12,
                  letterSpacing: '0.1em',
                  color: '#ECE8E1',
                }}
              >
                <span style={{ color: accentColor }}>[ {chip.icon} ]</span>
                <span>{chip.label}</span>
              </div>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 11,
              letterSpacing: '0.2em',
              color: 'rgba(236, 232, 225, 0.45)',
            }}
          >
            <span>POWERED BY</span>
            <span style={{ color: '#FF4655', fontWeight: 'bold' }}>
              SANGSAKALA.COM
            </span>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        {
          name: 'Oswald',
          data: oswaldBold,
          style: 'normal',
          weight: 700,
        },
        {
          name: 'Share Tech Mono',
          data: shareTechMono,
          style: 'normal',
          weight: 400,
        },
      ],
    }
  );
}
