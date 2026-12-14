export default function Layout({ children }: { children: unknown }) {
  return (
    <>
      <header>
        <a href="/">◒ Field Atlas</a>
        <span>Landscape journal</span>
      </header>
      <main>{children}</main>
      <footer>
        Field notes, volume 01{" "}
        <a href="https://ruxt.tech/docs/examples/">Built with Ruxt</a>
      </footer>
    </>
  );
}
