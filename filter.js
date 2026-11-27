/* Procent obniżki z tekstu karty x-kom. */
(function (root) {
  "use strict";

  function fold(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/ł/g, "l")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function parseAmount(raw) {
    const digits = String(raw || "").replace(/[ \u00a0\u202f]/g, "").replace(",", ".");
    const value = Number(digits);
    if (!Number.isFinite(value) || value < 1 || value > 200000) return null;
    return value;
  }

  function pricesIn(text) {
    const found = [];
    const re = /(\d{1,3}(?:[ \u00a0\u202f]\d{3})+|\d{1,6})(?:,(\d{2}))?\s*zł/gi;
    let match = re.exec(text);
    while (match) {
      const value = parseAmount(match[2] ? match[1] + "," + match[2] : match[1]);
      if (value !== null) found.push(value);
      match = re.exec(text);
    }
    return found;
  }

  function discountFromText(text) {
    const raw = String(text || "")
      .replace(/\s+(?=najniższa cena)/gi, "\n")
      .replace(/\s+(?=cena bez kodu)/gi, "\n")
      .replace(/\s+(?=cena:)/gi, "\n");
    const percents = [];
    const current = [];
    const reference = [];

    raw.split(/\n+/).forEach((line) => {
      const folded = fold(line);
      if (/\bdo\s+[-−–]?\s*\d{1,2}\s*%/.test(folded)) return;
      const badge = line.replace(/\s+/g, "").match(/^[-−–](\d{1,2})%$/);
      if (badge) {
        const value = Number(badge[1]);
        if (value >= 1 && value <= 90) percents.push(value);
      }
      const prices = pricesIn(line);
      if (!prices.length) return;
      if (/najnizsza|bez kodu/.test(folded)) reference.push.apply(reference, prices);
      else if (/raty|\/mc|miesi|dostaw/.test(folded)) return;
      else current.push.apply(current, prices);
    });

    let fromPrices = 0;
    if (current.length && reference.length) {
      const now = Math.min.apply(null, current);
      const was = Math.max.apply(null, reference);
      if (was > now) {
        const percent = Math.round((1 - now / was) * 100);
        if (percent >= 1 && percent <= 90) fromPrices = percent;
      }
    } else if (current.length >= 2) {
      const now = Math.min.apply(null, current);
      const was = Math.max.apply(null, current);
      if (was > now) {
        const percent = Math.round((1 - now / was) * 100);
        if (percent >= 5 && percent <= 90) fromPrices = percent;
      }
    }

    if (!percents.length) return fromPrices;
    return Math.max(fromPrices, Math.max.apply(null, percents));
  }

  root.XkomPrzecena = { discountFromText: discountFromText };
})(typeof globalThis !== "undefined" ? globalThis : this);
