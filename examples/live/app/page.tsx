export const title = "Live dashboard · Ruxt";
export const client = true;
export default function Home() {
  return <main>
    <header>Ruxt / Live dashboard</header>
    <h1>Server uptime</h1>
    <output id="uptime">Waiting for data</output>
    <p id="state" role="status">Connect with JavaScript enabled.</p>
    <button hidden id="toggle">Pause stream</button>
  </main>;
}
