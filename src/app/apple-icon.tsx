import { ImageResponse } from 'next/og';

export const size = {
  width: 180,
  height: 180,
};

export const contentType = 'image/png';

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0F1923',
        }}
      >
        <svg width="132" height="132" viewBox="0 0 32 32" fill="none">
          <polygon
            points="7,8 12.2,8 16,18.2 19.8,8 25,8 17.6,25.5 14.4,25.5"
            fill="#FF4655"
          />
          <polygon points="16,4.5 18.2,8.5 16,12.5 13.8,8.5" fill="#ECE8E1" />
        </svg>
      </div>
    ),
    {
      ...size,
    }
  );
}
