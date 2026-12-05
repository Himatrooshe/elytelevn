import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { getLanding } from "../../../lib/landing";

export const metadata: Metadata = { title: "Our founders" };

export default async function Founders() {
  const { founders } = await getLanding();
  if (!founders.people.length) notFound();
  return <main className="founders">
    <header className="founders-head"><div>{founders.eyebrow && <p className="eyebrow">{founders.eyebrow}</p>}<h1>{founders.title}</h1></div>{founders.intro && <p>{founders.intro}</p>}</header>
    <div className="founder-list">{founders.people.map((person, i) => <article className={`founder ${person.image ? "" : "plain"}`} key={person.name}>
      <p className="founder-big" aria-hidden="true">{person.name.split(" ")[0]}</p>
      {person.image && <div className="founder-photo"><b>{String(i + 1).padStart(2, "0")}</b><Image src={person.image} alt={person.name} fill sizes="(max-width: 820px) 84vw, 42vw"/></div>}
      <div className="founder-text">{person.role && <p className="role">{person.role}</p>}<h2>{person.name}</h2>{person.bio && <p className="bio">{person.bio}</p>}</div>
    </article>)}</div>
  </main>;
}
