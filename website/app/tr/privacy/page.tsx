import { Info } from "../../views.tsx";
export const client = true;
export const lang = "tr";
export const title = "Gizlilik · Ruxt";
export default function Page() {
  return <Info tr={true} privacy={true} />;
}
