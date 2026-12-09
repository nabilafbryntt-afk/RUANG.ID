import './globals.css';

export const metadata = {
  title: 'RUANG.ID — Performance Clipping Marketplace',
  description: 'Platform kampanye clipping berbasis performa views untuk Clipper, Brand, dan Admin.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
