// Demonstrate short-circuiting. This is not an authentication policy.
export default function methods(request) {
  if (!["GET", "POST"].includes(request.method))
    return { status: 405, body: { error: "Method not allowed" } };
}
