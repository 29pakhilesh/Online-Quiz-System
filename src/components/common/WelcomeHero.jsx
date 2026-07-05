import { useEffect, useMemo, useState } from "react";

export function WelcomeHero({ role, name }) {
  const greetings = useMemo(
    () => [
      { text: "Hello", lang: "English" },
      { text: "Hola", lang: "Spanish" },
      { text: "Bonjour", lang: "French" },
      { text: "Ciao", lang: "Italian" },
      { text: "Namaste", lang: "Hindi" },
      { text: "Konnichiwa", lang: "Japanese" },
      { text: "Annyeong", lang: "Korean" },
      { text: "Guten Tag", lang: "German" },
      { text: "Sawasdee", lang: "Thai" },
      { text: "Salaam", lang: "Arabic" },
    ],
    []
  );
  const [selected, setSelected] = useState(greetings[0]);
  useEffect(() => {
    setSelected(greetings[Math.floor(Math.random() * greetings.length)]);
  }, [greetings]);
  const who = role === "admin" ? "Admin" : name || "User";
  return (
    <section className="welcome-hero card">
      <p className="welcome-lang">{selected.lang}</p>
      <h2 className="welcome-title">
        {selected.text}, {who}
      </h2>
      <p className="welcome-sub">Welcome back to your {role} dashboard.</p>
    </section>
  );
}
