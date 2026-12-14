import { Heading } from "./components/heading.tsx";

export const title = "Ruxt journal";

export default function Home() {
  const posts: string[] = ["first-post", "server-components"];
  return <main>
    <Heading text="Ruxt journal" />
    <p>Edit app/page.tsx to get started.</p>
    <ul>{posts.map(slug => <li><a href={`/posts/${slug}`}>{slug}</a></li>)}</ul>
  </main>;
}
