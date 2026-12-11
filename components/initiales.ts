/** "Fatou Kiné Sarr" → "FK", "Cheikh 🍛" → "C": letters only, two at most. */
export function initiales(nom: string): string {
  const lettres = nom
    .split(/\s+/)
    .map((mot) => mot.match(/\p{L}/u)?.[0])
    .filter((l): l is string => !!l);
  return (lettres.slice(0, 2).join("") || Array.from(nom.trim())[0] || "?").toLocaleUpperCase("fr");
}
