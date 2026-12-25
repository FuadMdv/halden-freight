type MailTextProps = {
  text: string;
  /** The words the facts were read from. */
  quotes: string[];
  /** The words of the fact that is being checked now. */
  openQuote?: string;
  /** True when the answer was saved earlier and no model was called. */
  isSample: boolean;
};

/** The email itself. The words the facts were read from are marked, so a person can check them. */
export function MailText({ text, quotes, openQuote, isSample }: MailTextProps) {
  return (
    <>
      <p className="mail-text">
        {splitByQuotes(text, quotes).map((part, i) => (quotes.includes(part) ? <mark key={i} data-open={part === openQuote || undefined}>{part}</mark> : part))}
      </p>
      <p className="mail-note">Marked words are what the AI read.{isSample && " This is a sample email with a saved answer."}</p>
    </>
  );
}

function splitByQuotes(text: string, quotes: string[]): string[] {
  return quotes.reduce(
    (parts, quote) => parts.flatMap((part) => {
      const at = quotes.includes(part) ? -1 : part.indexOf(quote);
      return at < 0 ? [part] : [part.slice(0, at), quote, part.slice(at + quote.length)];
    }),
    [text],
  );
}
