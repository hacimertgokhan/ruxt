type Request = { params: { slug: string }; body: unknown };
export function GET({ params }: Request) {
  return { slug: params.slug };
}
export function POST({ params, body }: Request) {
  return { slug: params.slug, received: body };
}
