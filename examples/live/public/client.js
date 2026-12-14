const output = document.querySelector("#uptime");
const status = document.querySelector("#state");
const toggle = document.querySelector("#toggle");
let stream;
function connect() {
  stream = new EventSource("/events");
  status.textContent = "Connecting…";
  stream.onmessage = ({data}) => {
    const {uptime} = JSON.parse(data);
    if (!Number.isSafeInteger(uptime)) return;
    const unit = document.createElement("small");
    unit.textContent = " seconds";
    output.replaceChildren(String(uptime), unit);
    status.textContent = "Live · Updates every second";
  };
  stream.onerror = () => {
    status.textContent = stream.readyState === EventSource.CLOSED ? "Disconnected" : "Reconnecting…";
  };
  toggle.textContent = "Pause stream";
}
toggle.hidden = false;
toggle.onclick = () => {
  if (stream.readyState === EventSource.CLOSED) return connect();
  stream.close();
  status.textContent = "Paused";
  toggle.textContent = "Resume stream";
};
window.addEventListener("pagehide", () => stream.close());
window.addEventListener("pageshow", event => { if (event.persisted) connect(); });
connect();
