import Link from "next/link";
import { ArrowDown, ArrowUpRight, Orbit } from "lucide-react";

export default function LandingPage() {
  return <main className="premiere">
    <header className="mast"><Link href="/" className="wordmark"><Orbit aria-hidden="true"/>MoonStudio</Link><nav aria-label="Studio"><Link href="/workspace/history">History</Link><Link href="/workspace">Workspace ↗</Link></nav></header>
    <section className="poster">
      <div className="landscape" aria-hidden="true"><div className="sun"/><div className="ridge far"/><div className="ridge near"/></div>
      <div className="poster-copy"><p className="slug">A release tool for film &amp; music</p><h1>Idea<br/><em>Machine.</em></h1>
      <p className="deck">Give your song or short film a title, a description and the words to send it out into the world.</p>
      <Link className="ticket" href="/workspace">Open Idea Machine <ArrowUpRight size={18}/></Link></div>
      <a className="reel-link" href="#release"><ArrowDown size={16}/> Explore the release</a>
    </section>
    <section className="bill" id="release"><div><p className="slug">Inside the release</p><h2>The final<br/><em>cut.</em></h2></div>
    <div className="credits">{[["YouTube titles","Explore different angles on the same idea."],["Description","Turn the mood and story of your project into release copy."],["Hashtags","Pull out the themes that connect your work to its audience."]].map(([title,copy])=><article key={title}><h3>{title}</h3><p>{copy}</p></article>)}<Link className="ticket" href="/workspace">Start a brief <ArrowUpRight size={18}/></Link></div></section>
  </main>;
}
