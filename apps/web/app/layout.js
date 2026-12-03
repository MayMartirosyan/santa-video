// Корневой layout просто пропускает детей: <html> рендерят app/[locale]/layout.js и app/admin/layout.js,
// чтобы у каждого языка был свой lang="hy|ru|en".
export default function RootLayout({ children }) {
  return children;
}
