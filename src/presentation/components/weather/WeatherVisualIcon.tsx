import { memo, useId } from 'react';
import type { WeatherVisualKind } from '../../../domain/ports/weatherPort';

interface WeatherVisualIconProps {
  kind: WeatherVisualKind;
  weatherCode?: number;
  label?: string;
  size?: 'sm' | 'lg';
  testId?: string;
}

export const WeatherVisualIcon = memo(function WeatherVisualIcon({
  kind,
  weatherCode,
  label,
  size = 'lg',
  testId,
}: WeatherVisualIconProps) {
  const uid = useId().replace(/:/g, '');
  const dim = size === 'lg' ? 34 : 24;

  const sunGrad = `sun-${uid}`;
  const cloudLight = `cloud-l-${uid}`;
  const cloudDark = `cloud-d-${uid}`;
  const moonGrad = `moon-${uid}`;
  const boltGrad = `bolt-${uid}`;

  return (
    <svg
      width={dim}
      height={dim}
      viewBox="0 0 48 48"
      fill="none"
      role="img"
      aria-label={label ?? 'Hava durumu ikonu'}
      data-testid={testId}
      data-weather-kind={kind}
      data-wmo-code={typeof weatherCode === 'number' ? String(weatherCode) : undefined}
      className="shrink-0 select-none"
    >
      {label && <title>{label}</title>}
      <defs>
        <linearGradient id={sunGrad} x1="12" y1="8" x2="36" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
        <linearGradient id={cloudLight} x1="12" y1="16" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#D6D3CD" />
        </linearGradient>
        <linearGradient id={cloudDark} x1="10" y1="14" x2="38" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A8A29E" />
          <stop offset="100%" stopColor="#78716C" />
        </linearGradient>
        <linearGradient id={moonGrad} x1="14" y1="10" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#1E3A8A" />
        </linearGradient>
        <linearGradient id={boltGrad} x1="22" y1="26" x2="28" y2="44" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#C2593F" />
        </linearGradient>
      </defs>

      {kind === 'clear-day' && (
        <g>
          <g stroke="#D97706" strokeWidth="2.6" strokeLinecap="round">
            <line x1="24" y1="5.5" x2="24" y2="10" />
            <line x1="24" y1="38" x2="24" y2="42.5" />
            <line x1="5.5" y1="24" x2="10" y2="24" />
            <line x1="38" y1="24" x2="42.5" y2="24" />
            <line x1="10.9" y1="10.9" x2="14.1" y2="14.1" />
            <line x1="33.9" y1="33.9" x2="37.1" y2="37.1" />
            <line x1="37.1" y1="10.9" x2="33.9" y2="14.1" />
            <line x1="14.1" y1="33.9" x2="10.9" y2="37.1" />
          </g>
          <circle cx="24" cy="24" r="10.5" fill={`url(#${sunGrad})`} />
        </g>
      )}

      {kind === 'clear-night' && (
        <g>
          <path
            d="M28.5 9.5C21.2 10.2 15.5 16.4 15.5 24C15.5 32.1 22.1 38.5 30.2 38.5C34.2 38.5 37.8 36.8 40.3 34.1C38.6 34.6 36.8 34.8 34.9 34.6C27.9 33.9 22.6 27.9 22.8 20.8C22.9 16.2 25.1 12.1 28.5 9.5Z"
            fill={`url(#${moonGrad})`}
          />
          <circle cx="35.5" cy="13.5" r="1.7" fill="#D97706" />
          <circle cx="40.5" cy="20.5" r="1.2" fill="#6366F1" />
          <circle cx="11.5" cy="15.5" r="1.3" fill="#6366F1" />
        </g>
      )}

      {kind === 'partly-day' && (
        <g>
          <g stroke="#D97706" strokeWidth="2.2" strokeLinecap="round">
            <line x1="19" y1="7" x2="19" y2="10" />
            <line x1="9" y1="17" x2="12" y2="17" />
            <line x1="11.8" y1="9.8" x2="14" y2="12" />
            <line x1="26.2" y1="9.8" x2="24" y2="12" />
          </g>
          <circle cx="19" cy="17.5" r="7.5" fill={`url(#${sunGrad})`} />
          <path
            d="M16 37H35.5C39.6 37 43 33.8 43 29.8C43 26.1 40.2 23.1 36.6 22.7C35.4 18.2 31.3 15 26.5 15C21.3 15 17 18.8 16.2 23.8C12.7 24.3 10 27.2 10 30.8C10 34.2 12.7 37 16 37Z"
            fill={`url(#${cloudLight})`}
            stroke="#9C958C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {kind === 'partly-night' && (
        <g>
          <path
            d="M20.5 8.5C15.5 9.2 11.8 13.5 12 18.7C12.2 23.6 16.1 27.5 21 27.7C23.4 27.8 25.6 26.9 27.3 25.4C26.1 25.7 24.8 25.7 23.5 25.4C19.3 24.4 16.6 20.3 17.3 16C17.7 13.1 18.9 10.4 20.5 8.5Z"
            fill={`url(#${moonGrad})`}
          />
          <circle cx="10" cy="11" r="1.2" fill="#D97706" />
          <path
            d="M16 38H35.5C39.6 38 43 34.8 43 30.8C43 27.1 40.2 24.1 36.6 23.7C35.4 19.2 31.3 16 26.5 16C21.3 16 17 19.8 16.2 24.8C12.7 25.3 10 28.2 10 31.8C10 35.2 12.7 38 16 38Z"
            fill={`url(#${cloudLight})`}
            stroke="#8B92A3"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {kind === 'cloudy' && (
        <g>
          <path
            d="M21 28H37.5C40.8 28 43.5 25.4 43.5 22.2C43.5 19.2 41.3 16.8 38.4 16.5C37.4 12.8 34.1 10.2 30.2 10.2C25.9 10.2 22.4 13.3 21.8 17.4C18.9 17.8 16.7 20.2 16.7 23.1C16.7 25.8 18.6 28 21 28Z"
            fill={`url(#${cloudDark})`}
            opacity="0.88"
          />
          <path
            d="M12.5 37H33.5C37.9 37 41.5 33.6 41.5 29.4C41.5 25.5 38.5 22.3 34.7 21.9C33.4 17.1 29 13.7 23.8 13.7C18.3 13.7 13.7 17.7 12.9 23C9.2 23.5 6.5 26.6 6.5 30.4C6.5 34.1 9.2 37 12.5 37Z"
            fill={`url(#${cloudLight})`}
            stroke="#8C867E"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}

      {kind === 'fog' && (
        <g>
          <path
            d="M13 28.5H35C38.6 28.5 41.5 25.7 41.5 22.2C41.5 19 39 16.4 35.8 16.1C34.7 12.2 31.1 9.5 26.8 9.5C22.2 9.5 18.4 12.8 17.7 17.2C14.7 17.6 12.5 20.1 12.5 23.2C12.5 26.1 12.8 28.5 13 28.5Z"
            fill={`url(#${cloudLight})`}
            stroke="#9C958C"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <g stroke="#78716C" strokeWidth="2.4" strokeLinecap="round">
            <line x1="9" y1="33.5" x2="39" y2="33.5" />
            <line x1="13" y1="38.5" x2="35" y2="38.5" opacity="0.7" />
            <line x1="17" y1="43" x2="31" y2="43" opacity="0.45" />
          </g>
        </g>
      )}

      {kind === 'drizzle' && (
        <g>
          <path
            d="M13 29.5H34.5C38.4 29.5 41.5 26.5 41.5 22.7C41.5 19.2 38.8 16.4 35.4 16C34.2 11.8 30.3 8.8 25.7 8.8C20.8 8.8 16.7 12.4 16 17.1C12.7 17.6 10 20.3 10 23.7C10 27 11.4 29.5 13 29.5Z"
            fill={`url(#${cloudLight})`}
            stroke="#7A8EA8"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <g stroke="#3B82F6" strokeWidth="2.2" strokeLinecap="round">
            <line x1="17.5" y1="34" x2="15.5" y2="38" />
            <line x1="25" y1="34" x2="23" y2="38" />
            <line x1="32.5" y1="34" x2="30.5" y2="38" />
          </g>
        </g>
      )}

      {kind === 'rain' && (
        <g>
          <path
            d="M12.5 28.5H34.5C38.6 28.5 42 25.3 42 21.4C42 17.7 39.2 14.8 35.6 14.4C34.4 10.1 30.4 7 25.6 7C20.5 7 16.2 10.7 15.5 15.6C12 16.1 9.5 18.9 9.5 22.4C9.5 25.8 10.8 28.5 12.5 28.5Z"
            fill={`url(#${cloudDark})`}
            stroke="#57534E"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <g stroke="#2563EB" strokeWidth="2.6" strokeLinecap="round">
            <line x1="16.5" y1="33" x2="13.5" y2="41" />
            <line x1="24.5" y1="33" x2="21.5" y2="41" />
            <line x1="32.5" y1="33" x2="29.5" y2="41" />
          </g>
        </g>
      )}

      {kind === 'snow' && (
        <g>
          <path
            d="M12.5 28.5H34.5C38.6 28.5 42 25.3 42 21.4C42 17.7 39.2 14.8 35.6 14.4C34.4 10.1 30.4 7 25.6 7C20.5 7 16.2 10.7 15.5 15.6C12 16.1 9.5 18.9 9.5 22.4C9.5 25.8 10.8 28.5 12.5 28.5Z"
            fill={`url(#${cloudLight})`}
            stroke="#7AA3A0"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <g fill="#0F766E">
            <circle cx="16" cy="35" r="2.2" />
            <circle cx="24" cy="38.5" r="2.3" />
            <circle cx="32" cy="35" r="2.2" />
            <circle cx="19.5" cy="42.5" r="1.7" opacity="0.7" />
            <circle cx="29" cy="42.5" r="1.7" opacity="0.7" />
          </g>
        </g>
      )}

      {kind === 'storm' && (
        <g>
          <path
            d="M12 27.5H35C39.1 27.5 42.5 24.3 42.5 20.4C42.5 16.8 39.7 13.8 36.1 13.4C34.8 9.1 30.8 6 26 6C20.9 6 16.6 9.7 15.9 14.6C12.4 15.1 9.5 18 9.5 21.5C9.5 24.9 10.6 27.5 12 27.5Z"
            fill={`url(#${cloudDark})`}
            stroke="#57534E"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d="M25.5 25L19.5 34.5H24.5L22.5 43L31 32.5H25.8L28 25H25.5Z"
            fill={`url(#${boltGrad})`}
            stroke="#9A3412"
            strokeWidth="0.9"
            strokeLinejoin="round"
          />
          <line x1="15" y1="32.5" x2="13" y2="37.5" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="34.5" y1="32.5" x2="32.5" y2="37.5" stroke="#2563EB" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
});
