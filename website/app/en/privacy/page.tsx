import { Info } from "../../views.tsx";
export const client = true;
export const lang = "en";
export const title = "Privacy · Ruxt";
export default function Page() {
  return <Info tr={false} privacy={true} />;
}
