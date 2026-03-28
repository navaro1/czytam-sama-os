export { Head };

function Head(): React.JSX.Element {
  return (
    <>
      <meta name="apple-mobile-web-app-capable" content="yes" />
      <meta name="apple-mobile-web-app-status-bar-style" content="default" />
      <meta name="apple-mobile-web-app-title" content="sama-czytam" />
      <link rel="apple-touch-icon" href="/icon.svg" />
      <link rel="manifest" href="/manifest.webmanifest" />
      <meta name="theme-color" content="#FEFDF8" />
    </>
  );
}
