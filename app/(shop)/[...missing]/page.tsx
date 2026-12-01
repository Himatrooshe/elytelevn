import { notFound } from "next/navigation";

// Gives unknown addresses the shop's own "not found" page.
export default function Missing() { notFound(); }
