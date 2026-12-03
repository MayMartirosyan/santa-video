// Глобальная 404 для адресов вне языковых разделов (обычно сюда не попадают — middleware добавляет язык)
export default function GlobalNotFound() {
  return (
    <html lang="ru">
      <body style={{ margin: 0, minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#07070c', color: '#f5f3ee', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ fontSize: 64, margin: 0 }}>404</p>
          <a href="/" style={{ color: '#ff5a5f' }}>SantaVideo →</a>
        </div>
      </body>
    </html>
  );
}
