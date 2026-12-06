import { MissingPage } from "@/components/MissingPage";
export const metadata = {
  title: "Page outside the orbit",
  description:
    "This page could not be found. Explore Yasamin Soraghi’s projects or get in touch.",
};
export default async function NotFound() {
  return <MissingPage />;
}
