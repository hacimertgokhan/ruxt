import { Heading } from "../../components/heading.tsx";
type Props = { params: { slug: string }; query: { reader?: string } };
export default async function Post({ params, query }: Props) {
  return <article>
    <Heading text={params.slug} />
    <p>Hello, {query.reader ?? "reader"}.</p>
    <a href={"/api/posts/" + encodeURIComponent(params.slug)}>Open JSON</a>
  </article>;
}
