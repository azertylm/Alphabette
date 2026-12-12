import type { PrintDocument } from '../types';

interface PrintSheetProps {
  doc: PrintDocument | null;
}

export default function PrintSheet({ doc }: PrintSheetProps) {
  if (!doc) return null;

  if (doc.mode === 'stop-pub') {
    return (
      <div className="sp-print-only sp-print-stop-pub">
        <div
          style={{
            maxWidth: '14cm',
            margin: '1.5cm auto',
            padding: '1cm',
            border: '2px dashed #555555',
            textAlign: 'center',
            fontFamily: 'system-ui, -apple-system, sans-serif',
            color: '#111111',
          }}
        >
          <div
            style={{
              border: '4px solid #9F1239',
              borderRadius: '12px',
              padding: '0.9cm 0.8cm',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '34pt',
                fontWeight: 800,
                letterSpacing: '0.06em',
                color: '#9F1239',
              }}
            >
              STOP PUB
            </p>
            <p
              style={{
                margin: '10pt 0 0 0',
                fontSize: '14pt',
                fontWeight: 700,
                color: '#111111',
              }}
            >
              Pas de publicités, prospectus ni journaux gratuits.
            </p>
            <p
              style={{
                margin: '8pt 0 0 0',
                fontSize: '12pt',
                color: '#333333',
              }}
            >
              Merci pour votre respect · Courrier personnel uniquement.
            </p>
          </div>
          <p
            style={{
              margin: '12pt 0 0 0',
              fontSize: '9.5pt',
              color: '#555555',
            }}
          >
            Découpez le long des pointillés et collez sur votre boîte aux lettres (étiquette générée par SansPiège).
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="sp-print-only sp-print-letter">
      <div
        style={{
          maxWidth: '17cm',
          margin: '0 auto',
          fontFamily: 'system-ui, -apple-system, sans-serif',
          color: '#111111',
          lineHeight: 1.6,
          fontSize: '11.5pt',
        }}
      >
        {doc.title && (
          <h1
            style={{
              fontSize: '15pt',
              fontWeight: 700,
              marginBottom: '14pt',
              paddingBottom: '6pt',
              borderBottom: '1px solid #CCCCCC',
            }}
          >
            {doc.title}
          </h1>
        )}
        <pre
          style={{
            whiteSpace: 'pre-wrap',
            fontFamily: 'inherit',
            margin: 0,
          }}
        >
          {doc.content}
        </pre>
      </div>
    </div>
  );
}
