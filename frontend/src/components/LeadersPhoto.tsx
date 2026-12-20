import Image from "next/image";
import leaders from "@/assets/leaders.jpg";

/** Apostle Chrispen & Prophetess Yvonne Mahovo in the arch, with their names underneath. */
export default function LeadersPhoto() {
  return (
    <figure className="leaders-photo">
      <div className="arch">
        <Image
          src={leaders}
          alt="Apostle Chrispen Mahovo standing beside Prophetess Yvonne Mahovo, both dressed in purple"
          placeholder="blur"
          sizes="(max-width: 860px) 360px, 420px"
        />
      </div>
      <figcaption className="hero-caption">
        <strong>Apostle Chrispen &amp; Prophetess Yvonne Mahovo</strong>
        <span>Leading Heal The World Ministries International</span>
      </figcaption>
    </figure>
  );
}
