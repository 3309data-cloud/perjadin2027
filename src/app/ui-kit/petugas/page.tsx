import { devOnly } from "../Guard";
import { PetugasPreview } from "./Preview";
export const metadata = { title: "Pratinjau kerangka petugas" };
export default function Page() { devOnly(); return <PetugasPreview />; }
