import { ImageResponse } from '@vercel/og';

export const runtime = 'edge';

export async function GET() {
  try {
    return new ImageResponse(
      (
        <div
          style={{
            height: '100%',
            width: '100%',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0f172a',
            backgroundImage: 'radial-gradient(circle at 25px 25px, #1e293b 2%, transparent 0%), radial-gradient(circle at 75px 75px, #1e293b 2%, transparent 0%)',
            backgroundSize: '100px 100px',
            color: 'white',
            fontFamily: 'sans-serif',
            padding: '40px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
            <span style={{ fontSize: 50, marginRight: 15 }}>🎓</span>
            <span style={{ fontSize: 32, fontWeight: 'bold', color: '#38bdf8', letterSpacing: '0.05em' }}>
              GRADPATH AI
            </span>
          </div>

          <h1
            style={{
              fontSize: 56,
              fontWeight: 'bold',
              marginBottom: 20,
              textAlign: 'center',
              lineHeight: 1.2,
              background: 'linear-gradient(to right, #ffffff, #94a3b8)',
              backgroundClip: 'text',
              color: 'transparent',
            }}
          >
            Your AI-Powered Academic Strategist
          </h1>

          <p
            style={{
              fontSize: 24,
              color: '#94a3b8',
              textAlign: 'center',
              maxWidth: '800px',
            }}
          >
            Built specifically for GTU Engineering Students to master exams & boost retention
          </p>

          <div
            style={{
              position: 'absolute',
              bottom: 40,
              fontSize: 16,
              color: '#64748b',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span>gradpath.ai</span>
            <span>•</span>
            <span>PYQ Analysis & SRS Learning</span>
          </div>
        </div>
      ),
      {
        width: 1200,
        height: 630,
      }
    );
  } catch (e: any) {
    console.error("[OG Image] Error:", e);
    return new Response(`Failed to generate default OG image`, { status: 500 });
  }
}
