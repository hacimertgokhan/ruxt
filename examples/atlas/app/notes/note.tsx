import {notes} from "../notes.ts";
export default function Note({slug}:{slug:string}) {
  const i = notes.findIndex((n) => n.slug === slug);
  if (i < 0) return <h1>Note unavailable</h1>;
  const n = notes[i],
    next = notes[(i + 1) % notes.length];
  return (
    <>
      <section>
        <article>
          <time>{n.time}</time>
          <h1>{n.title}</h1>
          <p>{n.text}</p>
          <p>{n.detail}</p>
        </article>
        <img src={"/" + n.slug + ".svg"} alt={"Contour study for " + n.title} />
      </section>
      <nav>
        <a href={"/notes/" + next.slug + "/"}>Next · {next.title} ↗</a>
      </nav>
    </>
  );
}
