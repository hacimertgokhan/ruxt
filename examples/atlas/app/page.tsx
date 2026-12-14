import { notes } from "./notes.ts";
export const title = "Field Atlas | A day on foot";
export default function Page() {
  return (
    <>
      <section>
        <div>
          <h1>
            A day
            <br />
            <em>on foot.</em>
          </h1>
          <p>
            Three observations from a walk between the mountain and the sea.
          </p>
        </div>
        <img src="/ridge.svg" alt="Contour study of a sunlit ridge" />
      </section>
      <nav aria-label="Field notes">
        {notes.map((n, i) => (
          <a href={"/notes/" + n.slug + "/"}>
            <small>0{i + 1}</small>
            {n.title}
            <time>{n.time}</time>↗
          </a>
        ))}
      </nav>
    </>
  );
}
