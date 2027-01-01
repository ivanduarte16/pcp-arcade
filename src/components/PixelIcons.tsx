export function CoinIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="4" y="1" width="8" height="2" fill="#FFE66D" />
      <rect x="2" y="3" width="2" height="2" fill="#FFE66D" />
      <rect x="12" y="3" width="2" height="2" fill="#FF7A00" />
      <rect x="1" y="5" width="2" height="6" fill="#FFE66D" />
      <rect x="13" y="5" width="2" height="6" fill="#D95300" />
      <rect x="2" y="11" width="2" height="2" fill="#FF7A00" />
      <rect x="12" y="11" width="2" height="2" fill="#D95300" />
      <rect x="4" y="13" width="8" height="2" fill="#D95300" />
      <rect x="3" y="3" width="10" height="10" fill="#FFB000" />
      <rect x="4" y="4" width="8" height="8" fill="#FF9400" />
      <rect x="7" y="4" width="2" height="8" fill="#FFF3B0" />
      <rect x="6" y="5" width="1" height="2" fill="#FFF3B0" />
      <rect x="4" y="3" width="4" height="1" fill="#FFF3B0" />
    </svg>
  );
}

export function HeartIcon({ filled = true, size = 22 }: { filled?: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      {/* Crisp white pixel border */}
      <path
        d="M3 2h3v1h1v1h2V3h1V2h3v1h1v1h1v4h-1v1h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4v-1H3V9H2V8H1V4h1V3h1V2z"
        fill="#FFFFFF"
      />
      {filled ? (
        <>
          <path
            d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4V9H3V8H2V4h1V3z"
            fill="#FF0055"
          />
          <rect x="3" y="4" width="2" height="2" fill="#FF77AA" />
          <rect x="4" y="3" width="1" height="1" fill="#FFD1E3" />
          <rect x="11" y="7" width="2" height="2" fill="#B8003C" />
        </>
      ) : (
        <path
          d="M3 3h3v1h1v1h2V4h1V3h3v1h1v4h-1v1h-1v1h-1v1h-1v1H9v1H7v-1H6v-1H5v-1H4V9H3V8H2V4h1V3z"
          fill="#1B122A"
        />
      )}
    </svg>
  );
}

export function DashCubeIcon({
  size = 28,
  color = '#39FF14',
  accent = '#FF0099',
}: {
  size?: number;
  color?: string;
  accent?: string;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="0" y="0" width="16" height="16" fill={accent} />
      <rect x="1.5" y="1.5" width="13" height="13" fill="#06040D" />
      <rect x="2.5" y="2.5" width="11" height="11" fill={color} />
      <rect x="4" y="5" width="3" height="3" fill="#06040D" />
      <rect x="9" y="5" width="3" height="3" fill="#06040D" />
      <rect x="5" y="5.5" width="1" height="1" fill="#FFFFFF" />
      <rect x="10" y="5.5" width="1" height="1" fill="#FFFFFF" />
      <rect x="4" y="10" width="8" height="2" fill="#06040D" />
    </svg>
  );
}

export function SpikeIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <polygon points="8,1 15,15 1,15" fill="#FF0099" />
      <polygon points="8,5 12,14 4,14" fill="#0B0615" />
      <polygon points="8,8 10,13 6,13" fill="#FF7A00" />
    </svg>
  );
}

export function TrophyIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="2" width="10" height="6" fill="#FFB000" />
      <rect x="1" y="3" width="2" height="3" fill="#FF7A00" />
      <rect x="13" y="3" width="2" height="3" fill="#FF7A00" />
      <rect x="4" y="8" width="8" height="2" fill="#FF7A00" />
      <rect x="7" y="10" width="2" height="3" fill="#FFB000" />
      <rect x="4" y="13" width="8" height="2" fill="#FFE66D" />
      <rect x="5" y="3" width="2" height="4" fill="#FFF3B0" />
    </svg>
  );
}

export function SkullIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <rect x="3" y="2" width="10" height="9" fill="#FF0099" />
      <rect x="4" y="3" width="8" height="7" fill="#F4F2FF" />
      <rect x="5" y="5" width="2" height="2" fill="#06040D" />
      <rect x="9" y="5" width="2" height="2" fill="#06040D" />
      <rect x="7" y="8" width="2" height="1" fill="#06040D" />
      <rect x="5" y="11" width="6" height="3" fill="#F4F2FF" />
      <rect x="6" y="12" width="1" height="2" fill="#06040D" />
      <rect x="9" y="12" width="1" height="2" fill="#06040D" />
    </svg>
  );
}

export function BoltIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <polygon points="9,1 3,9 7,9 6,15 13,7 9,7" fill="#39FF14" />
      <polygon points="9,3 5,8 8,8 7.5,12 11,8 8,8" fill="#B8FF9E" />
    </svg>
  );
}

export function StarIcon({ size = 16, color = '#FF7A00' }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" shapeRendering="crispEdges" aria-hidden="true">
      <polygon points="8,1 10,6 15,6 11,9.5 12.5,15 8,11.5 3.5,15 5,9.5 1,6 6,6" fill={color} />
    </svg>
  );
}
